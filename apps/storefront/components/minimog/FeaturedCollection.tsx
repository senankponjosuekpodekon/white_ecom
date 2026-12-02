import Link from "next/link"
import { getProducts } from "@/lib/get-products"
import { getCategories } from "@/lib/get-categories"
import { MinimogProductCard } from "./ProductCard"
import type { MinimogSectionProps } from "./types"

type FeaturedCollectionSettings = {
  heading?: string
  title?: string
  subheading?: string
  description?: string
  collection?: string
  limit?: number
  products_to_show?: number
  view_all_text?: string
  view_all_link?: string
  show_description?: boolean
}

export async function MinimogFeaturedCollection({
  id,
  settings,
  locale = "fr",
}: MinimogSectionProps) {
  const s = settings as FeaturedCollectionSettings
  const limit = s.products_to_show ?? s.limit ?? 8

  let categoryId: string | undefined
  if (s.collection) {
    const categories = await getCategories(locale)
    categoryId =
      categories.find((c) => c.handle === s.collection || c.id === s.collection)?.id ?? s.collection
  }
  const products = await getProducts(
    Math.min(Math.max(limit, 1), 24),
    categoryId,
    0,
    undefined,
    undefined,
    locale
  )

  const heading = s.heading ?? s.title
  const viewAllHref = s.view_all_link ?? `/${locale}/minimog/products`

  return (
    <section id={id} className="m-section m-featured-collection-section py-12">
      <div className="container-fluid mx-auto px-4 sm:px-6 lg:px-8">
        {(heading || s.subheading || s.description) && (
          <div className="m-section__header mb-8 text-center">
            {s.subheading && (
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                {s.subheading}
              </p>
            )}
            {heading && <h2 className="text-2xl font-semibold md:text-3xl">{heading}</h2>}
            {s.description && (
              <p className="mx-auto mt-3 max-w-2xl text-sm text-neutral-500">{s.description}</p>
            )}
          </div>
        )}

        {products.length === 0 ? (
          <p className="py-10 text-center text-sm text-neutral-400">Aucun produit disponible.</p>
        ) : (
          <div className="m-mixed-layout__inner grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
            {products.slice(0, limit).map((product) => (
              <MinimogProductCard
                key={product.id}
                product={product}
                locale={locale}
                showDescription={s.show_description !== false}
              />
            ))}
          </div>
        )}

        {s.view_all_text && (
          <div className="mt-10 text-center">
            <Link
              href={viewAllHref}
              className="inline-block border border-neutral-900 px-8 py-3 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-neutral-900 hover:text-white"
            >
              {s.view_all_text}
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
