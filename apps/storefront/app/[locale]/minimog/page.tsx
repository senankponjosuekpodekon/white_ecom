import { getStoreConfig } from "@/lib/get-store-config"
import { getLocalizedContent, type MinimogSection } from "@/lib/content"
import { locales, defaultLocale, type Locale } from "@/i18n"
import { MinimogSectionRenderer } from "@/components/minimog/SectionRenderer"
import { createRegistry } from "@/components/minimog/registry"

export const dynamic = "force-dynamic"

const defaultSections: MinimogSection[] = [
  { id: "minimog-header", type: "header", enabled: true, settings: { sticky_header: true } },
  {
    id: "sf-home__slideshow",
    type: "slider",
    enabled: true,
    design: "default",
    settings: {
      container: "w-full",
      slideshow_height: "large",
      show_overlay: true,
      dots_position: "right",
      dots_color: "light",
      show_dots: true,
      show_arrows: false,
      autorotate: true,
      autorotate_speed: 6,
      use_content_above: true,
      custom_class: "sf-home__slideshow",
      animations: "fade-in",
    },
    blocks: {
      "slide-0": {
        type: "slider_item",
        settings: {
          background: "https://images.unsplash.com/photo-1591533985794-4b172c7b0b87?q=80&w=1920&auto=format&fit=crop",
          content_in_container: false,
          content_position: "left middle",
          text_alignment: "left",
          text_size: "medium",
          text_color: "white",
          subheading: "Willkommen bei",
          title: "Container kaufen",
          description: "<p>Schnell, sicher und deutschlandweit geliefert.</p>",
          image_link: "",
          button_text: "Container entdecken",
          button_link: "/fr/minimog/collections",
          button_style: "m-button--white",
          button_size: "",
          second_button_text: "",
          second_button_link: "",
          second_button_style: "m-button--primary",
          second_button_size: "",
          show_footer: false,
          footer_alignment: "end",
          footer_text: "",
          footer_button: "",
          footer_link: "",
          enable_preload_image: false,
        },
      },
      "slide-1": {
        type: "slider_item",
        settings: {
          slide_layout: "boxed",
          background: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=1920&auto=format&fit=crop",
          content_position: "left middle",
          text_alignment: "left",
          text_size: "medium",
          text_color: "white",
          subheading: "Qualité certifiée",
          title: "Lagersysteme",
          description: "<p>Regale, Elektrik und individuelle Anpassungen für jeden Einsatz.</p>",
          button_text: "Angebot ansehen",
          button_link: "/fr/minimog/products",
        },
      },
    },
    block_order: ["slide-0", "slide-1"],
  },
  {
    id: "minimog-promo-bar",
    type: "scrolling-promotion",
    enabled: true,
    settings: {
      items: ["Livraison dans toute l'Allemagne", "Paiement sécurisé", "Support 7j/7"],
      background: "#111111",
      text_color: "#ffffff",
    },
  },
  { id: "minimog-featured-collection", type: "featured-collection", enabled: true, settings: { title: "Beliebte Container", view_all_text: "Alle ansehen" } },
  {
    id: "minimog-collection-list",
    type: "collection-list",
    enabled: true,
    settings: { heading: "Kategorien entdecken", limit: 6 },
  },
  {
    id: "minimog-features",
    type: "feature-columns",
    enabled: true,
    settings: { layout: "grid" },
    blocks: {
      "u-1": { type: "feature", settings: { icon: "truck", title: "Livraison dans toute l'Allemagne", text: "Expédition rapide et suivie sur tout le territoire." } },
      "u-2": { type: "feature", settings: { icon: "shield", title: "Paiement sécurisé", text: "Transactions chiffrées et modes de paiement reconnus." } },
      "u-3": { type: "feature", settings: { icon: "headset", title: "Support 7j/7", text: "Une équipe disponible pour vous accompagner." } },
      "u-4": { type: "feature", settings: { icon: "refresh", title: "Retours simples", text: "Retour facile selon nos conditions de vente." } },
    },
    block_order: ["u-1", "u-2", "u-3", "u-4"],
  },
  {
    id: "minimog-about",
    type: "about",
    enabled: true,
    settings: { layout: "text", subheading: "Notre histoire" },
  },
  {
    id: "minimog-image-with-text",
    type: "image-with-text",
    enabled: true,
    settings: {
      image: "https://images.unsplash.com/photo-1494412574643-ff11b0a5c1c3?q=80&w=1200&auto=format&fit=crop",
      image_position: "left",
      subheading: "Qualité contrôlée",
      heading: "Des containers inspectés avant expédition",
      text: "<p>Chaque unité est vérifiée par nos équipes avant livraison : structure, étanchéité et finitions.</p>",
      button_text: "Découvrir le catalogue",
      button_link: "/fr/minimog/products",
    },
  },
  {
    id: "minimog-testimonials",
    type: "testimonials",
    enabled: true,
    settings: { heading: "Das sagen unsere Kunden", autoplay: true },
    blocks: {
      "t-1": { type: "testimonial", settings: { rating: 5, quote: "<p>Schnelle Lieferung, Container in einwandfreiem Zustand. Klare Empfehlung.</p>", author: "Markus H.", role: "Bauunternehmen" } },
      "t-2": { type: "testimonial", settings: { rating: 5, quote: "<p>Unkomplizierte Bestellung und sehr guter Service. Gerne wieder.</p>", author: "Sabine K.", role: "Event-Agentur" } },
      "t-3": { type: "testimonial", settings: { rating: 4, quote: "<p>Faire Preise und professionelle Beratung. Der Bürocontainer ist top.</p>", author: "Jonas W.", role: "Handwerksbetrieb" } },
    },
    block_order: ["t-1", "t-2", "t-3"],
  },
  {
    id: "minimog-faq",
    type: "collapsible",
    enabled: true,
    settings: { heading: "Häufige Fragen" },
    blocks: {
      "f-1": { type: "collapsible_row", settings: { title: "Wie schnell wird geliefert?", content: "<p>Je nach Standort liefern wir in wenigen Tagen deutschlandweit.</p>" } },
      "f-2": { type: "collapsible_row", settings: { title: "Kann ich den Container zurückgeben?", content: "<p>Ja, innerhalb der gesetzlichen Widerrufsfrist und gemäß unseren AGB.</p>" } },
      "f-3": { type: "collapsible_row", settings: { title: "Gibt es Zubehör und Umbauten?", content: "<p>Wir bieten Regale, Elektrik, Klima und individuelle Anpassungen an.</p>" } },
    },
    block_order: ["f-1", "f-2", "f-3"],
  },
  { id: "minimog-footer", type: "footer", enabled: true, settings: { show_social: true, newsletter: true } },
]

export default async function MinimogHome({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  const locale = locales.includes(raw as Locale) ? (raw as Locale) : defaultLocale

  let sections = defaultSections
  try {
    const config = await getStoreConfig()
    const localized = getLocalizedContent(
      config.content,
      locale,
      (config.defaultLanguage as Locale) ?? defaultLocale
    )
    const minimog = localized.minimog
    if (minimog?.sections) {
      const order = minimog.sectionOrder ?? minimog.sections.map((s) => s.id)
      const byId = new Map(minimog.sections.map((s) => [s.id, s]))
      sections = order.map((id) => byId.get(id)).filter((s): s is NonNullable<typeof s> => !!s) as typeof defaultSections
    }
  } catch {
    // keep default
  }

  const registry = createRegistry(locale)

  return (
    <MinimogSectionRenderer sections={sections} registry={registry} />
  )
}
