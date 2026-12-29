import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { keyClient } from "../../../utils/buyer-accounts"
import { requestReturn, returnableOrder, type ReturnableOrder } from "../../../utils/returns"
import { readThemeToken } from "../../../utils/theme-token"

const access = { token: z.string().max(600).optional(), order_id: z.string().max(80).optional() }
const schema = z.object({
  ...access,
  items: z.array(z.object({ id: z.string(), quantity: z.number().int().positive() })).min(1).max(100),
  reason: z.string().trim().min(3).max(1000),
})

// The buyer proves the order is theirs by the emailed link or their account.
async function ownOrder(req: MedusaRequest, input: { token?: string; order_id?: string }) {
  const client = await keyClient(req)
  const fromLink = input.token ? readThemeToken(input.token, "return")?.owner : undefined
  const auth = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } }).auth_context
  const orderId = fromLink ?? input.order_id
  if (!client || !orderId) return null
  const order = await returnableOrder(req.scope, orderId)
  if (!order || order.channel !== client.sales_channel_id) return null
  if (!fromLink && !(auth?.actor_type === "customer" && order.customerId === auth.actor_id)) return null
  return order
}

const view = (order: ReturnableOrder) => ({
  number: order.displayId,
  currency: order.currency,
  closed: order.status === "canceled",
  items: order.items.map(({ id, title, quantity }) => ({ id, title, quantity })),
  return: order.return ?? null,
})

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const order = await ownOrder(req, {
    token: req.query.token ? String(req.query.token) : undefined,
    order_id: req.query.order_id ? String(req.query.order_id) : undefined,
  })
  if (!order) {
    res.status(404).json({ error: "Unknown order" })
    return
  }
  res.json({ order: view(order) })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = schema.safeParse(req.body)
  if (!body.success) {
    res.status(400).json({ error: "invalid" })
    return
  }
  const order = await ownOrder(req, body.data)
  if (!order) {
    res.status(404).json({ error: "Unknown order" })
    return
  }
  const result = await requestReturn(req.scope, order.id, body.data.items as { id: string; quantity: number }[], body.data.reason)
  if (typeof result === "string") {
    res.status(409).json({ error: result })
    return
  }
  res.json({ return: result })
}
