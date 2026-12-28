import { getCategories } from "@/lib/get-categories"
import { getProducts } from "@/lib/get-products"
import { MinimogCollectionTabsClient, type CollectionTab } from "./CollectionTabsClient"
import type { MinimogSectionProps } from "./types"
import type { Locale } from "@/i18n"

type Settings = {
  heading?: string
  title?: string
  subheading?: string
  collections?: string[]
  limit_tabs?: number
  limit?: number
  products_to_show?: number
  view_all_text?: string
}

// Tabs of collections: each tab shows the products of one collection.
export async function MinimogCollectionTabs({
  id,
  settings,
  locale = "fr",
}: MinimogSectionProps) {
  const s = (settings ?? {}) as Settings
  const loc = locale as Locale
  let categories = (await getCategories(loc)) as Array<{
    id: string
    name: string
    handle: string
  }>
  if (s.collections?.length) {
    const wanted = new Set(s.collections)
    categories = categories.filter((c) => wanted.has(c.handle) || wanted.has(c.id))
  }
  categories = categories.slice(0, s.limit_tabs ?? 4)

  const perTab = Math.min(Math.max(s.products_to_show ?? s.limit ?? 8, 1), 24)
  const tabs: CollectionTab[] = await Promise.all(
    categories.map(async (c) => ({
      id: c.id,
      handle: c.handle,
      name: c.name,
      products: await getProducts(perTab, c.id, 0, undefined, undefined, loc),
    }))
  )

  return (
    <MinimogCollectionTabsClient
      id={id}
      heading={s.heading ?? s.title}
      subheading={s.subheading}
      tabs={tabs}
      locale={loc}
      viewAllLabel={s.view_all_text}
    />
  )
}
