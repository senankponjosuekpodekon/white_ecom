import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { channelProductIds } from "./channel-products"

export type CatalogProduct = {
  id: string
  title: string
  /** Also sold by another store, so its price is not this merchant's alone. */
  shared: boolean
  variants: {
    id: string
    title: string
    priceSetId: string | null
    prices: { currency_code: string; amount: number; min_quantity: number | null }[]
  }[]
}

/** The store's products with their normal prices. */
export async function storeCatalog(
  container: MedusaContainer,
  channel: string
): Promise<CatalogProduct[]> {
  const ids = await channelProductIds(container, [channel])
  if (!ids.length) return []
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data } = await query.graph({
    entity: "product",
    fields: [
      "id", "title",
      "sales_channels.id",
      "variants.id", "variants.title",
      "variants.price_set.id",
      "variants.price_set.prices.amount",
      "variants.price_set.prices.currency_code",
      "variants.price_set.prices.min_quantity",
      "variants.price_set.prices.price_list_id",
      "variants.price_set.prices.price_rules.attribute",
    ],
    filters: { id: ids },
  })
  return (data as any[])
    .map((product) => ({
      id: product.id,
      title: product.title,
      shared: (product.sales_channels ?? []).some((c: any) => c && c.id !== channel),
      variants: (product.variants ?? []).map((variant: any) => ({
        id: variant.id,
        title: variant.title,
        priceSetId: variant.price_set?.id ?? null,
        prices: (variant.price_set?.prices ?? [])
          .filter((p: any) => p && !p.price_list_id && !p.price_rules?.length)
          .map((p: any) => ({
            currency_code: p.currency_code,
            amount: Number(p.amount),
            min_quantity: p.min_quantity ?? null,
          })),
      })),
    }))
    .sort((a, b) => a.title.localeCompare(b.title))
}
