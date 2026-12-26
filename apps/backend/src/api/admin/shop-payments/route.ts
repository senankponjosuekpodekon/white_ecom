import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { GATEWAYS, takes, type GatewayId } from "../../../utils/gateways"
import { isPaid, payableOrder } from "../../../utils/order-pay"
import { adminStore } from "../../../utils/shop-admin"
import { paymentSettings, savePaymentSettings } from "../../../utils/shop-payments"

const account = z.object({ enabled: z.boolean(), sandbox: z.boolean() })
const keys = z.record(z.string(), z.string().max(500))
const schema = z.object({
  cod: z.boolean(),
  transfer: z.boolean(),
  instructions: z.string().max(1000),
  online: z
    .object({ stripe: account, paypal: account, paystack: account, fedapay: account, kkiapay: account })
    .partial(),
  keys: z
    .object({ stripe: keys, paypal: keys, paystack: keys, fedapay: keys, kkiapay: keys })
    .partial(),
})

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const { settings, keys: stored } = await paymentSettings(req.scope, store.client.id)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data } = await query.graph({
    entity: "order",
    fields: ["id"],
    filters: { sales_channel_id: store.channel },
    pagination: { take: 30, skip: 0, order: { created_at: "DESC" } },
  })
  const orders: Record<string, unknown>[] = []
  for (const row of data) {
    const order = await payableOrder(req.scope, row.id)
    if (!order) continue
    orders.push({
      id: order.id,
      number: order.displayId,
      email: order.email,
      total: order.captured || order.total,
      currency: order.currency,
      method: order.payment.paid?.method ?? order.payment.method ?? null,
      paid: isPaid(order),
      refunded: order.refunded > 0 && order.refunded >= order.captured,
    })
  }
  res.json({
    lang: store.lang,
    currency: store.currency,
    cod: !!settings.cod,
    transfer: !!settings.transfer,
    instructions: settings.instructions ?? "",
    // Secrets are only reported as present.
    gateways: (Object.keys(GATEWAYS) as GatewayId[]).map((id) => ({
      id,
      label: GATEWAYS[id].label,
      usable: takes(GATEWAYS[id], store.currency),
      currencies: GATEWAYS[id].currencies,
      enabled: !!settings.online?.[id]?.enabled,
      sandbox: !!settings.online?.[id]?.sandbox,
      fields: GATEWAYS[id].fields.map((f) => ({
        ...f,
        set: !!stored[id]?.[f.name],
      })),
    })),
    orders,
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const body = schema.safeParse(req.body)
  if (!body.success) {
    res.status(400).json({ error: "Invalid settings" })
    return
  }
  const { keys: submitted, ...settings } = body.data
  await savePaymentSettings(req.scope, store.client.id, settings, submitted)
  res.json({ success: true })
}
