import crypto from "crypto"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { createPromotionsWorkflow, deletePromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { z } from "@medusajs/framework/zod"
import { adminStore } from "../../../utils/shop-admin"

const date = z.string().datetime().optional()

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    /** Empty for a discount applied without a code. */
    code: z.string().regex(/^[A-Za-z0-9_-]{3,30}$/).optional(),
    type: z.enum(["percentage", "fixed", "free_shipping"]),
    value: z.number().positive().max(10_000_000).optional(),
    min_amount: z.number().positive().max(100_000_000).optional(),
    starts_at: date,
    ends_at: date,
    usage_limit: z.number().int().positive().max(1_000_000).optional(),
  }),
  z.object({ action: z.literal("delete"), id: z.string() }),
])

const AUTO = "AUTO-"

// A code belongs to the store its sales channel rule names.
async function storePromotions(req: MedusaRequest, channel: string) {
  const promotions = req.scope.resolve(Modules.PROMOTION) as any
  const all = await promotions.listPromotions(
    {},
    { relations: ["application_method", "rules", "rules.values", "campaign"], take: null }
  )
  return (all as any[]).filter((p) =>
    p.rules?.some(
      (r: any) => r.attribute === "sales_channel_id" && r.values?.some((v: any) => v.value === channel)
    )
  )
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const promotions = await storePromotions(req, store.channel)
  res.json({
    lang: store.lang,
    currency: store.currency,
    promotions: promotions.map((p) => ({
      id: p.id,
      code: p.is_automatic ? null : p.code,
      type:
        p.application_method?.target_type === "shipping_methods"
          ? "free_shipping"
          : p.application_method?.type,
      value: Number(p.application_method?.value),
      min_amount: Number(
        p.rules?.find((r: any) => r.attribute === "original_item_total")?.values?.[0]?.value ?? 0
      ),
      starts_at: p.campaign?.starts_at ?? null,
      ends_at: p.campaign?.ends_at ?? null,
      usage_limit: p.limit ?? null,
      used: p.used ?? 0,
    })),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const body = schema.safeParse(req.body)
  const invalid =
    !body.success ||
    (body.data.action === "create" &&
      ((body.data.type !== "free_shipping" && !body.data.value) ||
        (body.data.type === "percentage" && body.data.value! > 100) ||
        (body.data.starts_at && body.data.ends_at && body.data.ends_at <= body.data.starts_at)))
  if (invalid) {
    res.status(400).json({ error: "invalid" })
    return
  }
  if (body.data.action === "delete") {
    const { id } = body.data
    if (!(await storePromotions(req, store.channel)).some((p) => p.id === id)) {
      res.status(404).json({ error: "unknown" })
      return
    }
    await deletePromotionsWorkflow(req.scope).run({ input: { ids: [id] } })
    res.json({ success: true })
    return
  }
  const { type, value, min_amount, starts_at, ends_at, usage_limit } = body.data
  const automatic = !body.data.code
  const code = body.data.code?.toUpperCase() ?? `${AUTO}${crypto.randomBytes(6).toString("hex").toUpperCase()}`
  // Codes are unique across the platform.
  const promotions = req.scope.resolve(Modules.PROMOTION) as any
  if ((await promotions.listPromotions({ code })).length) {
    res.status(409).json({ error: "taken" })
    return
  }
  const shipping = type === "free_shipping"
  await createPromotionsWorkflow(req.scope).run({
    input: {
      promotionsData: [
        {
          code,
          type: "standard",
          status: "active",
          is_automatic: automatic,
          ...(usage_limit ? { limit: usage_limit } : {}),
          ...(starts_at || ends_at
            ? {
                campaign: {
                  name: `${store.client.slug}: ${code}`,
                  campaign_identifier: `${store.client.slug}-${code}-${Date.now()}`,
                  starts_at: starts_at ? new Date(starts_at) : undefined,
                  ends_at: ends_at ? new Date(ends_at) : undefined,
                },
              }
            : {}),
          application_method: {
            type: shipping ? "percentage" : type,
            value: shipping ? 100 : value!,
            target_type: shipping ? "shipping_methods" : "order",
            allocation: "across",
            // An amount of money only makes sense in the store's currency.
            ...(type === "fixed" || min_amount ? { currency_code: store.currency } : {}),
          },
          rules: [
            { attribute: "sales_channel_id", operator: "eq", values: [store.channel] },
            ...(min_amount
              ? [
                  { attribute: "original_item_total", operator: "gte", values: [String(min_amount)] },
                  { attribute: "currency_code", operator: "eq", values: [store.currency] },
                ]
              : []),
          ],
        },
      ],
    } as any,
  })
  res.json({ success: true })
}
