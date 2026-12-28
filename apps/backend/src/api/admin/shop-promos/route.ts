import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { createPromotionsWorkflow, deletePromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { z } from "@medusajs/framework/zod"
import { adminStore } from "../../../utils/shop-admin"

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    code: z.string().regex(/^[A-Za-z0-9_-]{3,30}$/),
    type: z.enum(["percentage", "fixed"]),
    value: z.number().positive().max(10_000_000),
  }),
  z.object({ action: z.literal("delete"), id: z.string() }),
])

// A code belongs to the store its sales channel rule names.
async function storePromotions(req: MedusaRequest, channel: string) {
  const promotions = req.scope.resolve(Modules.PROMOTION) as any
  const all = await promotions.listPromotions(
    {},
    { relations: ["application_method", "rules", "rules.values"], take: null }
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
      code: p.code,
      type: p.application_method?.type,
      value: Number(p.application_method?.value),
    })),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const body = schema.safeParse(req.body)
  if (!body.success || (body.data.action === "create" && body.data.type === "percentage" && body.data.value > 100)) {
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
  const { code, type, value } = body.data
  // Codes are unique across the platform.
  const promotions = req.scope.resolve(Modules.PROMOTION) as any
  if ((await promotions.listPromotions({ code: code.toUpperCase() })).length) {
    res.status(409).json({ error: "taken" })
    return
  }
  await createPromotionsWorkflow(req.scope).run({
    input: {
      promotionsData: [
        {
          code: code.toUpperCase(),
          type: "standard",
          status: "active",
          application_method: {
            type,
            value,
            target_type: "order",
            allocation: "across",
            ...(type === "fixed" ? { currency_code: store.currency } : {}),
          },
          rules: [{ attribute: "sales_channel_id", operator: "eq", values: [store.channel] }],
        },
      ],
    },
  })
  res.json({ success: true })
}
