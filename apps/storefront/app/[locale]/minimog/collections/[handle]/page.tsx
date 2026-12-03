import { notFound } from "next/navigation"
import Link from "next/link"
import { getCategories } from "@/lib/get-categories"
import { getProducts } from "@/lib/get-products"
import { MinimogProductCard } from "@/components/minimog/ProductCard"
import { locales, defaultLocale, type Locale } from "@/i18n"
import { MinimogHeader } from "@/components/minimog/Header"
import { MinimogFooter } from "@/components/minimog/Footer"

export const dynamic = "force-dynamic"

export default async function MinimogCollectionPage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>
}) {
  const { locale: raw, handle } = await params
  const locale = locales.includes(raw as Locale) ? (raw as Locale) : defaultLocale
  const [categories, allProducts] = await Promise.all([getCategories(locale), getProducts(100, undefined, 0, undefined, undefined, locale)])

  const category = categories.find((c) => c.handle === handle)
  if (!category) {
    notFound()
  }

  const products = allProducts.filter((p) =>
    p.categories?.some((c) => c.id === category.id)
  )

  return (
    <>
      <MinimogHeader id="minimog-header" settings={{ sticky_header: true }} locale={locale} />
      <main className="min-h-screen bg-white py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="breadcrumbs" className="text-sm text-gray-500 mb-4">
            <Link href={`/${locale}/minimog`} className="hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <Link href={`/${locale}/minimog/collections`} className="hover:underline">Kategorien</Link>
            <span className="mx-2">/</span>
            <span className="text-gray-900">{category.name}</span>
          </nav>
          <h1 className="text-3xl font-bold text-gray-900 mb-8">{category.name}</h1>
          {products.length === 0 ? (
            <p className="text-gray-500">Keine Produkte in dieser Kategorie.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <MinimogProductCard key={product.id} product={product} locale={locale} />
              ))}
            </div>
          )}
        </div>
      </main>
      <MinimogFooter id="minimog-footer" settings={{ show_social: true, newsletter: true }} locale={locale} />
    </>
  )
}
