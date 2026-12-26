"use client"

import { useState } from "react"
import { MinimogProductCard } from "./ProductCard"
import type { Product } from "@/lib/types"
import type { Locale } from "@/i18n"

export type CollectionTab = {
  id: string
  handle: string
  name: string
  products: Product[]
}

export function MinimogCollectionTabsClient({
  id,
  heading,
  subheading,
  tabs,
  locale,
  viewAllLabel = "Tout voir",
}: {
  id?: string
  heading?: string
  subheading?: string
  tabs: CollectionTab[]
  locale: Locale
  viewAllLabel?: string
}) {
  const [active, setActive] = useState(0)
  const tab = tabs[active]

  return (
    <section id={id} className="m-section m-collection-tabs py-12">
      <div className="container-fluid mx-auto px-4 sm:px-6 lg:px-8">
        {(heading || subheading) && (
          <div className="mb-6 text-center">
            {subheading && (
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                {subheading}
              </p>
            )}
            {heading && <h2 className="text-2xl font-semibold md:text-3xl">{heading}</h2>}
          </div>
        )}

        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {tabs.map((t, i) => (
            <button
              key={t.handle}
              type="button"
              onClick={() => setActive(i)}
              className={`border px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
                i === active
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 text-neutral-600 hover:border-neutral-400"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {tab && tab.products.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
            {tab.products.map((product) => (
              <MinimogProductCard
                key={product.id}
                product={product}
                locale={locale}
              />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-neutral-400">
            Aucun produit dans cette collection.
          </p>
        )}

        {tab && (
          <div className="mt-10 text-center">
            <a
              href={`/${locale}/products?cat=${tab.id}`}
              className="inline-block border border-neutral-900 px-8 py-3 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-neutral-900 hover:text-white"
            >
              {viewAllLabel}
            </a>
          </div>
        )}
      </div>
    </section>
  )
}
