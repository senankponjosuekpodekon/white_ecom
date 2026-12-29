import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { title: "Exporter mes données", intro: "Fichiers CSV, lisibles par Excel ou Google Sheets. Ils ne contiennent que votre boutique.", orders: "Commandes", products: "Produits et prix", customers: "Clients" },
  en: { title: "Export my data", intro: "CSV files that open in Excel or Google Sheets. They hold your store only.", orders: "Orders", products: "Products and prices", customers: "Customers" },
  de: { title: "Meine Daten exportieren", intro: "CSV-Dateien für Excel oder Google Tabellen. Sie enthalten nur Ihren Shop.", orders: "Bestellungen", products: "Produkte und Preise", customers: "Kunden" },
  es: { title: "Exportar mis datos", intro: "Archivos CSV que se abren en Excel o Google Sheets. Solo contienen su tienda.", orders: "Pedidos", products: "Productos y precios", customers: "Clientes" },
  pt: { title: "Exportar os meus dados", intro: "Ficheiros CSV que abrem no Excel ou Google Sheets. Contêm apenas a sua loja.", orders: "Encomendas", products: "Produtos e preços", customers: "Clientes" },
}

const ExportsPage = () => {
  const t = pick(TEXT, useStoreLang())
  return (
    <Container className="flex max-w-xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      <Text>{t.intro}</Text>
      {(["orders", "products", "customers"] as const).map((type) => (
        <a key={type} className="rounded border px-3 py-2 underline" href={`/admin/shop-export?type=${type}`} download>
          {t[type]} (CSV)
        </a>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Exports",
  nested: "/orders",
  rank: 4,
})

export default ExportsPage
