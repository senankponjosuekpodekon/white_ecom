import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { api, pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

// One menu entry for everything that sets up the store.
const PAGES = ["theme", "pages", "delivery", "shop-payments", "translations", "reviews", "subscription"] as const
type Page = (typeof PAGES)[number]

const TEXT: Record<"fr" | "en" | "de" | "es" | "pt", { title: string } & Record<Page, [string, string]>> = {
  fr: { title: "Ma boutique", theme: ["Thème", "Couleurs, polices, logo et page d'accueil"], pages: ["Pages", "Contenus et textes juridiques"], delivery: ["Livraison et taxes", "Pays livrés, frais et taxes"], "shop-payments": ["Paiements", "Moyens de paiement et encaissements"], translations: ["Traductions", "Vos produits dans la langue des acheteurs"], reviews: ["Avis clients", "Publier ou masquer les avis"], subscription: ["Abonnement", "Votre formule et vos factures"] },
  en: { title: "My store", theme: ["Theme", "Colours, fonts, logo and home page"], pages: ["Pages", "Content and legal texts"], delivery: ["Delivery and taxes", "Countries, fees and taxes"], "shop-payments": ["Payments", "Payment methods and money received"], translations: ["Translations", "Your products in your buyers' language"], reviews: ["Reviews", "Publish or hide reviews"], subscription: ["Subscription", "Your plan and invoices"] },
  de: { title: "Mein Shop", theme: ["Design", "Farben, Schriften, Logo und Startseite"], pages: ["Seiten", "Inhalte und Rechtstexte"], delivery: ["Versand und Steuern", "Länder, Kosten und Steuern"], "shop-payments": ["Zahlungen", "Zahlungsarten und Eingänge"], translations: ["Übersetzungen", "Ihre Produkte in der Sprache der Käufer"], reviews: ["Bewertungen", "Bewertungen zeigen oder ausblenden"], subscription: ["Abonnement", "Ihr Tarif und Ihre Rechnungen"] },
  es: { title: "Mi tienda", theme: ["Tema", "Colores, fuentes, logo y página de inicio"], pages: ["Páginas", "Contenidos y textos legales"], delivery: ["Envío e impuestos", "Países, gastos e impuestos"], "shop-payments": ["Pagos", "Medios de pago y cobros"], translations: ["Traducciones", "Sus productos en el idioma de los compradores"], reviews: ["Opiniones", "Publicar u ocultar opiniones"], subscription: ["Suscripción", "Su plan y sus facturas"] },
  pt: { title: "A minha loja", theme: ["Tema", "Cores, fontes, logótipo e página inicial"], pages: ["Páginas", "Conteúdos e textos legais"], delivery: ["Entrega e impostos", "Países, portes e impostos"], "shop-payments": ["Pagamentos", "Meios de pagamento e recebimentos"], translations: ["Traduções", "Os seus produtos na língua dos compradores"], reviews: ["Avaliações", "Publicar ou ocultar avaliações"], subscription: ["Subscrição", "O seu plano e faturas"] },
}

// The parts of the look of the store, in the order of PARTS.
const PARTS = ["appearance", "home", "product", "content", "navigation", "seo", "ai"] as const

const PART_TEXT = {
  fr: ["Apparence", "Page d'accueil", "Page produit", "Contenu", "Navigation", "Référencement", "Assistant IA"],
  en: ["Appearance", "Home page", "Product page", "Content", "Navigation", "SEO", "AI assistant"],
  de: ["Erscheinungsbild", "Startseite", "Produktseite", "Inhalte", "Navigation", "SEO", "KI-Assistent"],
  es: ["Apariencia", "Página de inicio", "Página de producto", "Contenido", "Navegación", "SEO", "Asistente IA"],
  pt: ["Aparência", "Página inicial", "Página de produto", "Conteúdo", "Navegação", "SEO", "Assistente IA"],
}

const MyStorePage = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const parts = pick(PART_TEXT, lang)
  const [platform, setPlatform] = useState(false)

  // The platform's Stripe setup is the super admin's alone.
  useEffect(() => {
    api("/admin/users/me")
      .then((res) => setPlatform(res.ok && !res.data.user?.metadata?.client_id))
      .catch(() => undefined)
  }, [])

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      <div className="grid gap-3 sm:grid-cols-2">
        {PAGES.map((page) => (
          <Link key={page} to={`/${page}`} className="rounded-lg border p-4 hover:bg-ui-bg-base-hover">
            <Text weight="plus">{t[page][0]}</Text>
            <Text size="small" className="text-ui-fg-subtle">{t[page][1]}</Text>
          </Link>
        ))}
      </div>
      <Heading level="h2">{t.theme[0]}</Heading>
      <div className="flex flex-wrap gap-2">
        {PARTS.map((part, i) => (
          <Link key={part} to={`/theme/${part}`} className="rounded-full border px-3 py-1 text-sm hover:bg-ui-bg-base-hover">
            {parts[i]}
          </Link>
        ))}
        {platform && (
          <Link to="/theme/payments" className="rounded-full border px-3 py-1 text-sm hover:bg-ui-bg-base-hover">
            Stripe
          </Link>
        )}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Ma boutique / My store", rank: 3 })

export default MyStorePage
