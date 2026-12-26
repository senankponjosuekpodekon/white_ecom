import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { settleOrder, type OrderPayment } from "../utils/order-pay"

// Buyers who paid but closed the page before coming back.
export default async function settleOrders(container: MedusaContainer) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
  const since = new Date(Date.now() - 2 * 24 * 3600 * 1000)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "metadata"],
    filters: { created_at: { $gte: since } },
    pagination: { take: 500, skip: 0, order: { created_at: "DESC" } },
  })
  for (const order of data) {
    const payment = order.metadata?.payment as OrderPayment | undefined
    // A widget payment has no reference to ask about until the buyer returns.
    if (payment?.paid || !payment?.attempts?.some((a) => a.ref)) continue
    await settleOrder(container, order.id).catch(() => false)
  }
}

export const config = { name: "settle-orders", schedule: "*/10 * * * *" }
