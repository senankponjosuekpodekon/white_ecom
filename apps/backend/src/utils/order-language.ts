import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { productTexts } from "./translations"

/** The language the order was placed in, and product titles in that language. */
export async function orderLanguage(container: MedusaContainer, orderId: string) {
  const orders = container.resolve(Modules.ORDER) as any
  const order = await orders.retrieveOrder(orderId, { relations: ["items"] })
  const locale = String(order.metadata?.locale ?? process.env.DEFAULT_LANGUAGE ?? "fr")
  const ids = (order.items ?? []).map((i: any) => i.product_id).filter(Boolean)
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data } = ids.length
    ? await query.graph({ entity: "product", fields: ["id", "metadata"], filters: { id: ids } })
    : { data: [] }
  const titles = new Map<string, string>()
  for (const product of data) {
    const title = productTexts(product.metadata)[locale]?.title
    if (title) titles.set(product.id, title)
  }
  return { locale, titles }
}
