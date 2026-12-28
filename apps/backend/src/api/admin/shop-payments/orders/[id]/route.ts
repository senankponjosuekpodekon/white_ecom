import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { markOrderPaid, payableOrder, refundOrder, settleOrder } from "../../../../../utils/order-pay"
import { adminStore } from "../../../../../utils/shop-admin"

const schema = z.object({ action: z.enum(["paid", "check", "refund", "refund-manual"]) })

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const body = schema.safeParse(req.body)
  const order = await payableOrder(req.scope, req.params.id)
  if (!body.success || order?.client.id !== store.client.id) {
    res.status(404).json({ error: "Unknown order" })
    return
  }
  const { action } = body.data
  try {
    if (action === "paid") {
      // Money received outside any provider: cash, transfer, mobile money.
      const method = order.payment.method === "cod" ? "cod" : "transfer"
      await markOrderPaid(req.scope, order.id, method)
    } else if (action === "check") {
      res.json({ result: (await settleOrder(req.scope, order.id)) ? "done" : "not-paid" })
      return
    } else {
      const result = await refundOrder(req.scope, order.id, action === "refund-manual")
      res.status(result === "done" ? 200 : result === "not-paid" ? 409 : 422).json({ result })
      return
    }
    res.json({ result: "done" })
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`[order-pay] ${action} ${order.id}: ${(error as Error).message}`)
    res.status(502).json({ error: "The operation failed" })
  }
}
