import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { syncPrices } from "../utils/sync-prices"

export default async function productCurrenciesHandler({
  event: { name, data },
  container,
}: SubscriberArgs<{ id: string }>) {
  try {
    let productId = data.id
    if (name.startsWith("product-variant.")) {
      const products = container.resolve(Modules.PRODUCT) as any
      productId = (await products.retrieveProductVariant(data.id)).product_id
    }
    // Let the channel assignment of a new product happen first.
    if (name === "product.created") await new Promise((r) => setTimeout(r, 1000))
    await syncPrices(container, { productId })
  } catch (error) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[currencies] ${name}: ${(error as Error).message}`)
  }
}

export const config: SubscriberConfig = {
  event: ["product.created", "product.updated", "product-variant.updated", "product-variant.created"],
}
