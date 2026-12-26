import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { resolveRequestClient } from "../../../../../utils/client-resolver"
import { isPaid, payableOrder, startOrderPayment } from "../../../../../utils/order-pay"
import { paymentMethods, paymentSettings } from "../../../../../utils/shop-payments"

const schema = z.object({
  method: z.enum(["stripe", "paypal", "paystack", "fedapay", "kkiapay", "cod", "transfer"]),
  locale: z.enum(["fr", "en", "de", "es", "pt"]).default("en"),
})

// The order id is unguessable and only reaches the store it belongs to.
async function ownOrder(req: MedusaRequest) {
  const client = await resolveRequestClient(req)
  const order = await payableOrder(req.scope, req.params.id)
  return client && order?.client.id === client.id ? order : null
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const order = await ownOrder(req)
  if (!order) {
    res.status(404).json({ message: "Unknown order" })
    return
  }
  const { settings } = await paymentSettings(req.scope, order.client.id)
  res.json({
    paid: isPaid(order),
    method: order.payment.method ?? null,
    instructions: order.payment.method === "transfer" ? (settings.instructions ?? "") : "",
    methods: isPaid(order) || order.status === "canceled"
      ? []
      : await paymentMethods(req.scope, order.client.id, order.currency),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = schema.safeParse(req.body)
  const order = body.success ? await ownOrder(req) : null
  if (!body.success || !order) {
    res.status(404).json({ message: "Unknown order" })
    return
  }
  try {
    res.json(await startOrderPayment(req.scope, order, body.data.method, body.data.locale))
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[order-pay] ${order.id}: ${(error as Error).message}`)
    res.status(400).json({ message: "The payment could not start" })
  }
}
