import Image from "next/image"
import Link from "next/link"
import { getCategories } from "@/lib/get-categories"
import type { MinimogSectionProps } from "./types"

type CollectionListSettings = {
  heading?: string
  title?: string
  subheading?: string
  limit?: number
  collections?: string[]
  layout?: string // "grid" | "carousel" | "banner"
}

type Category = {
  id: string
  name: string
  handle: string
  metadata?: { image?: string }
}

function Tile({
  category,
  locale,
  size = "square",
}: {
  category: Category
  locale: string
  size?: "square" | "tall"
}) {
  return (
    <Link
      href={`/${locale}/minimog/collections/${category.handle}`}
      className={`group relative block overflow-hidden bg-neutral-100 ${
        size === "tall" ? "aspect-[3/4]" : "aspect-square"
      }`}
    >
      {category.metadata?.image ? (
        <Image
          src={category.metadata.image}
          alt={category.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          unoptimized
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-3xl font-bold text-neutral-300">
          {category.name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4">
        <span className="text-sm font-semibold text-white">{category.name}</span>
      </span>
    </Link>
  )
}

export async function MinimogCollectionList({ id, settings, locale = "fr" }: MinimogSectionProps) {
  const s = (settings ?? {}) as CollectionListSettings
  let categories = (await getCategories(locale)) as Category[]
  if (s.collections?.length) {
    const wanted = new Set(s.collections)
    categories = categories.filter((c) => wanted.has(c.handle) || wanted.has(c.id))
  }
  categories = categories.slice(0, s.limit ?? 6)

  const heading = s.heading ?? s.title
  const layout = s.layout === "carousel" || s.layout === "banner" ? s.layout : "grid"

  return (
    <section id={id} className="m-section m-collection-list py-12">
      <div className="container-fluid mx-auto px-4 sm:px-6 lg:px-8">
        {(heading || s.subheading) && (
          <div className="m-section__header mb-8 text-center">
            {s.subheading && (
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                {s.subheading}
              </p>
            )}
            {heading && <h2 className="text-2xl font-semibold md:text-3xl">{heading}</h2>}
          </div>
        )}

        {layout === "carousel" ? (
          // Horizontal scroll, snap per tile — works on mobile and desktop.
          <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
            <div className="flex w-max snap-x gap-4">
              {categories.map((c) => (
                <div key={c.id} className="w-48 shrink-0 snap-start md:w-56">
                  <Tile category={c} locale={locale} />
                </div>
              ))}
            </div>
          </div>
        ) : layout === "banner" ? (
          // Editorial mosaic: first tile is a wide banner, the rest fill in.
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((c, i) => (
              <div
                key={c.id}
                className={i === 0 ? "col-span-2 md:row-span-2" : "col-span-1"}
              >
                <Tile category={c} locale={locale} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {categories.map((c) => (
              <Tile key={c.id} category={c} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
