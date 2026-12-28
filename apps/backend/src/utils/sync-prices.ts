import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"
import { priceList, type Rates } from "./currency"

type VariantRow = {
  price_set?: {
    id: string
    prices?: { currency_code: string; amount: number; price_list_id?: string | null }[]
  }
}

/**
 * Writes the derived currency prices of a store's products. Goes through the
 * pricing module so that it emits no product event.
 */
export async function syncPrices(
  container: MedusaContainer,
  filter: { productId?: string; salesChannelId?: string }
) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "sales_channels.id",
      "variants.price_set.id",
      "variants.price_set.prices.currency_code",
      "variants.price_set.prices.amount",
      "variants.price_set.prices.price_list_id",
    ],
    filters: filter.productId
      ? { id: filter.productId }
      : { sales_channels: { id: filter.salesChannelId } },
  })
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const clients = (await service.listClients(
    { status: "active" },
    { take: null }
  )) as unknown as ClientRecord[]
  const pricing = container.resolve(Modules.PRICING) as any

  for (const product of products) {
    const channels = (product.sales_channels ?? []).map((c: { id: string }) => c.id)
    const client = clients.find((c) => channels.includes(c.sales_channel_id))
    const config = (client?.config ?? {}) as { defaultCurrency?: string; rates?: Rates }
    const main = config.defaultCurrency
    if (!main || !config.rates || !Object.keys(config.rates).length) continue
    for (const variant of (product.variants ?? []) as VariantRow[]) {
      const base = variant.price_set?.prices?.find(
        (p) => p.currency_code === main && !p.price_list_id
      )
      if (!variant.price_set || !base) continue
      await pricing.addPrices([
        {
          priceSetId: variant.price_set.id,
          prices: priceList(Number(base.amount), main, config.rates),
        },
      ])
    }
  }
}
