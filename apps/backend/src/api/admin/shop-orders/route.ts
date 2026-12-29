import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { createManualOrder } from "../../../utils/manual-order"
import { adminStore } from "../../../utils/shop-admin"
import { storeCatalog } from "../../../utils/store-catalog"

const text = z.string().trim().max(200)

const schema = z.object({
  items: z
    .array(
      z.object({
        variant_id: z.string(),
        quantity: z.number().int().positive().max(10_000),
        unit_price: z.number().min(0).max(100_000_000).optional(),
      })
    )
    .min(1)
    .max(50),
  email: z.string().trim().email().optional().or(z.literal("").transform(() => undefined)),
  first_name: text.min(1),
  last_name: text.optional(),
  phone: text.optional(),
  address_1: text.min(1),
  city: text.min(1),
  postal_code: text.optional(),
  country_code: z.string().regex(/^[A-Za-z]{2}$/),
  currency: z.string().regex(/^[a-z]{3}$/),
  payment: z.enum(["cod", "transfer", "paid"]),
  operation_id: z.string().trim().min(8).max(100).optional(),
})

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const config = (store.client.config ?? {}) as { currencies?: string[]; defaultCountry?: string }
  res.json({
    lang: store.lang,
    currency: store.currency,
    currencies: config.currencies?.length ? config.currencies : [store.currency],
    country: config.defaultCountry ?? "",
    products: await storeCatalog(req.scope, store.channel),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const body = schema.safeParse(req.body)
  const currencies = (store.client.config as { currencies?: string[] })?.currencies ?? [store.currency]
  if (!body.success || !currencies.includes(body.data.currency)) {
    res.status(400).json({ error: "invalid" })
    return
  }
  try {
    res.json({ order: await createManualOrder(req.scope, store.client, body.data) })
  } catch (error) {
    const message = (error as Error).message
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).warn(`[manual-order] ${message}`)
    const stock = /inventory|stock/i.test(message)
    const expected = stock || (error as { type?: string }).type === MedusaError.Types.NOT_ALLOWED
    res.status(expected ? 409 : 500).json({
      error: stock ? "stock" : /country/i.test(message) ? "country" : "failed",
    })
  }
}
