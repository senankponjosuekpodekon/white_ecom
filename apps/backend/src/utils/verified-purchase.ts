import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

type Order = {
  items?: { product_id?: string | null }[]
  fulfillments?: { shipped_at?: unknown; delivered_at?: unknown; canceled_at?: unknown }[]
}

/** A purchase counts once the order holding the product has been sent. */
export function hasReceived(orders: Order[], productId: string): boolean {
  return orders.some(
    (order) =>
      order.items?.some((item) => item?.product_id === productId) &&
      order.fulfillments?.some(
        (f) => f && !f.canceled_at && (f.shipped_at || f.delivered_at)
      )
  )
}

export async function isVerifiedPurchase(
  container: MedusaContainer,
  customerId: string,
  productId: string
): Promise<boolean> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "items.product_id",
      "fulfillments.shipped_at",
      "fulfillments.delivered_at",
      "fulfillments.canceled_at",
    ],
    filters: { customer_id: customerId },
  })
  return hasReceived(data, productId)
}
