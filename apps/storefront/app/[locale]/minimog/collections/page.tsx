import Image from "next/image"
import Link from "next/link"
import { getCategories } from "@/lib/get-categories"
import { getProducts } from "@/lib/get-products"
import { locales, defaultLocale, type Locale } from "@/i18n"
import { MinimogHeader } from "@/components/minimog/Header"
import { MinimogFooter } from "@/components/minimog/Footer"

export const dynamic = "force-dynamic"

export default async function MinimogCollectionsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  const locale = locales.includes(raw as Locale) ? (raw as Locale) : defaultLocale
  const [categories, products] = await Promise.all([getCategories(locale), getProducts(100, undefined, 0, undefined, undefined, locale)])

  const stats = new Map<string, { count: number; thumbnail?: string | null }>()
  for (const product of products) {
    for (const category of product.categories ?? []) {
      const current = stats.get(category.id) ?? { count: 0 }
      current.count += 1
      if (!current.thumbnail && product.thumbnail) {
        current.thumbnail = product.thumbnail
      }
      stats.set(category.id, current)
    }
  }

  return (
    <>
      <MinimogHeader id="minimog-header" settings={{ sticky_header: true }} locale={locale} />
      <main className="min-h-screen bg-white py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Kategorien</h1>
          {categories.length === 0 ? (
            <p className="text-gray-500">Keine Kategorien verfügbar.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {categories.map((category) => {
                const stat = stats.get(category.id) ?? { count: 0 }
                return (
                  <Link
                    key={category.id}
                    href={`/${locale}/minimog/collections/${category.handle}`}
                    className="group relative block aspect-square overflow-hidden bg-neutral-100"
                  >
                    {stat.thumbnail ? (
                      <Image
                        src={stat.thumbnail}
                        alt={category.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        unoptimized
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-4xl font-bold text-neutral-300">
                        {category.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                      <span className="block text-sm font-semibold text-white">{category.name}</span>
                      <span className="block text-xs text-white/70">{stat.count} Produkte</span>
                    </span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </main>
      <MinimogFooter id="minimog-footer" settings={{ show_social: true, newsletter: true }} locale={locale} />
    </>
  )
}
