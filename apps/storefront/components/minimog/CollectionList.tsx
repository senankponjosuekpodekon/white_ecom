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
}

export async function MinimogCollectionList({ id, settings, locale = "fr" }: MinimogSectionProps) {
  const s = settings as CollectionListSettings
  let categories = await getCategories(locale)
  if (s.collections?.length) {
    const wanted = new Set(s.collections)
    categories = categories.filter((c) => wanted.has(c.handle) || wanted.has(c.id))
  }
  categories = categories.slice(0, s.limit ?? 6)

  const heading = s.heading ?? s.title

  return (
    <section id={id} className="m-section m-collection-list py-12">
      <div className="container-fluid mx-auto px-4 sm:px-6 lg:px-8">
        {heading && (
          <div className="m-section__header mb-8 text-center">
            <h2 className="text-2xl font-semibold md:text-3xl">{heading}</h2>
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((category) => {
            const meta = (category as unknown as { metadata?: { image?: string } }).metadata
            return (
              <Link
                key={category.id}
                href={`/${locale}/minimog/collections/${category.handle}`}
                className="group relative block aspect-square overflow-hidden bg-neutral-100"
              >
                {meta?.image ? (
                  <Image
                    src={meta.image}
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
          })}
        </div>
      </div>
    </section>
  )
}
