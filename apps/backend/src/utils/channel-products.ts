import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/**
 * Product ids linked to the given sales channels. Reads the link table: the
 * product module itself cannot filter on sales channels.
 */
export async function channelProductIds(
  scope: MedusaContainer,
  salesChannelIds: string[],
  productIds?: string[]
): Promise<string[]> {
  if (!salesChannelIds.length || productIds?.length === 0) {
    return []
  }
  const query = scope.resolve(ContainerRegistrationKeys.QUERY) as any
  const filters: Record<string, unknown> = { sales_channel_id: salesChannelIds }
  if (productIds) {
    filters.product_id = productIds
  }
  const { data } = await query.graph({
    entity: "product_sales_channel",
    fields: ["product_id"],
    filters,
  })
  return (data as { product_id: string }[]).map((row) => row.product_id)
}
