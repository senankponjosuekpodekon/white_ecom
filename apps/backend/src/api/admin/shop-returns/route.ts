import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { decideReturn } from "../../../utils/returns"
import { adminStore } from "../../../utils/shop-admin"

const schema = z.object({
  order_id: z.string(),
  action: z.enum(["approve", "refuse", "receive", "refund", "refund-manual"]),
  note: z.string().trim().max(1000).optional(),
  amount: z.number().positive().optional(),
})

const PAGE = 500

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const orders = req.scope.resolve(Modules.ORDER) as any
  const returns: unknown[] = []
  for (let skip = 0; ; skip += PAGE) {
    const page = await orders.listOrders(
      { sales_channel_id: store.channel },
      { select: ["id", "display_id", "email", "currency_code", "metadata"], skip, take: PAGE, order: { created_at: "DESC" } }
    )
    for (const order of page) {
      if (Array.isArray(order.metadata?.return?.items)) {
        returns.push({
          order_id: order.id,
          number: order.display_id,
          email: order.email,
          currency: order.currency_code,
          ...order.metadata.return,
        })
      }
    }
    if (page.length < PAGE) break
  }
  res.json({ lang: store.lang, returns })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const body = schema.safeParse(req.body)
  if (!body.success) {
    res.status(400).json({ error: "invalid" })
    return
  }
  const { order_id, action, note, amount } = body.data
  try {
    const result = await decideReturn(req.scope, store.client, order_id!, action!, { note, amount })
    if (typeof result === "string") {
      res.status(result === "unknown" ? 404 : 409).json({ error: result })
      return
    }
    res.json({ return: result })
  } catch (error) {
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).error(`[returns] ${action} ${order_id}: ${(error as Error).message}`)
    res.status(502).json({ error: "failed" })
  }
}
