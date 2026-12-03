import { getProducts } from "@/lib/get-products"
import { locales, defaultLocale, type Locale } from "@/i18n"
import { MinimogHeader } from "@/components/minimog/Header"
import { MinimogFooter } from "@/components/minimog/Footer"
import { MinimogProductCard } from "@/components/minimog/ProductCard"

export const dynamic = "force-dynamic"

export default async function MinimogProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  const locale = locales.includes(raw as Locale) ? (raw as Locale) : defaultLocale
  const products = await getProducts(24, undefined, 0, undefined, undefined, locale)

  return (
    <>
      <MinimogHeader id="minimog-header" settings={{ sticky_header: true }} locale={locale} />
      <main className="min-h-screen bg-white py-12">
        <div className="container-fluid mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Container</h1>
          {products.length === 0 ? (
            <p className="text-gray-500">Keine Produkte verfügbar.</p>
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
