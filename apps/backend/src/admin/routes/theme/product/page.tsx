import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import { pick } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"
import { LANGUAGE_NAMES, useShopLanguages } from "../../../lib/use-shop-languages"

const TEXT = {
  fr: { loadFailed: "Impossible de charger le contenu", saveFailed: "Erreur lors de la sauvegarde", title: "Page produit", intro: "Configurez les blocs affichés sur la fiche produit (inspiré de Shopify).", language: "Langue :", layout: "Disposition", split: "Divisée (média à gauche)", stacked: "Empilée (média au-dessus)", slider: "Diaporama (média pleine largeur)", templatesTitle: "Modèles", blocks: "Blocs", empty: "Aucun bloc. Ajoutez-en ci-dessous.", add: "Ajouter un bloc", choose: "— Choisir —", saving: "Sauvegarde...", save: "Sauvegarder", saved: "Sauvegardé !", templates: { classique: "Classique", venteflash: "Vente flash", premium: "Premium" }, types: { breadcrumb: "Fil d'Ariane", gallery: "Galerie", title: "Titre", price: "Prix", tabs: "Onglets (description / livraison)", buy_buttons: "Boutons d'achat", meta: "Méta (SKU / marque)", badges: "Badges", shipping_info: "Info livraison", trust_badge: "Badge de confiance", inventory_status: "Statut stock", share: "Partage social", recommendations: "Produits similaires", sticky_atc: "Bouton d'ajout au panier fixe" } },
  en: { loadFailed: "Could not load the content", saveFailed: "Could not save", title: "Product page", intro: "Set up the blocks shown on the product page (inspired by Shopify).", language: "Language:", layout: "Layout", split: "Split (media on the left)", stacked: "Stacked (media on top)", slider: "Slider (full-width media)", templatesTitle: "Templates", blocks: "Blocks", empty: "No blocks. Add some below.", add: "Add a block", choose: "— Choose —", saving: "Saving...", save: "Save", saved: "Saved!", templates: { classique: "Classic", venteflash: "Flash sale", premium: "Premium" }, types: { breadcrumb: "Breadcrumb", gallery: "Gallery", title: "Title", price: "Price", tabs: "Tabs (description / delivery)", buy_buttons: "Buy buttons", meta: "Meta (SKU / brand)", badges: "Badges", shipping_info: "Delivery info", trust_badge: "Trust badge", inventory_status: "Stock status", share: "Social sharing", recommendations: "Related products", sticky_atc: "Sticky add to cart" } },
  de: { loadFailed: "Inhalt konnte nicht geladen werden", saveFailed: "Fehler beim Speichern", title: "Produktseite", intro: "Richten Sie die Blöcke der Produktseite ein (von Shopify inspiriert).", language: "Sprache:", layout: "Layout", split: "Geteilt (Medien links)", stacked: "Gestapelt (Medien oben)", slider: "Slider (Medien in voller Breite)", templatesTitle: "Vorlagen", blocks: "Blöcke", empty: "Keine Blöcke. Fügen Sie unten welche hinzu.", add: "Block hinzufügen", choose: "— Auswählen —", saving: "Wird gespeichert...", save: "Speichern", saved: "Gespeichert!", templates: { classique: "Klassisch", venteflash: "Blitzangebot", premium: "Premium" }, types: { breadcrumb: "Brotkrümelnavigation", gallery: "Galerie", title: "Titel", price: "Preis", tabs: "Tabs (Beschreibung / Versand)", buy_buttons: "Kaufbuttons", meta: "Metadaten (SKU / Marke)", badges: "Badges", shipping_info: "Versandinfo", trust_badge: "Vertrauenssiegel", inventory_status: "Lagerstatus", share: "Teilen in sozialen Netzwerken", recommendations: "Ähnliche Produkte", sticky_atc: "Fixierter Warenkorb-Button" } },
  es: { loadFailed: "No se pudo cargar el contenido", saveFailed: "Error al guardar", title: "Página de producto", intro: "Configure los bloques de la ficha de producto (inspirado en Shopify).", language: "Idioma:", layout: "Disposición", split: "Dividida (imágenes a la izquierda)", stacked: "Apilada (imágenes arriba)", slider: "Carrusel (imágenes a todo el ancho)", templatesTitle: "Plantillas", blocks: "Bloques", empty: "No hay bloques. Añada alguno abajo.", add: "Añadir un bloque", choose: "— Elegir —", saving: "Guardando...", save: "Guardar", saved: "¡Guardado!", templates: { classique: "Clásica", venteflash: "Venta flash", premium: "Premium" }, types: { breadcrumb: "Ruta de navegación", gallery: "Galería", title: "Título", price: "Precio", tabs: "Pestañas (descripción / envío)", buy_buttons: "Botones de compra", meta: "Metadatos (SKU / marca)", badges: "Insignias", shipping_info: "Información de envío", trust_badge: "Sello de confianza", inventory_status: "Estado del stock", share: "Compartir en redes", recommendations: "Productos similares", sticky_atc: "Botón de añadir al carrito fijo" } },
  pt: { loadFailed: "Não foi possível carregar o conteúdo", saveFailed: "Erro ao salvar", title: "Página do produto", intro: "Configure os blocos exibidos na página do produto (inspirado no Shopify).", language: "Idioma:", layout: "Layout", split: "Dividido (mídia à esquerda)", stacked: "Empilhado (mídia acima)", slider: "Carrossel (mídia em largura total)", templatesTitle: "Modelos", blocks: "Blocos", empty: "Nenhum bloco. Adicione abaixo.", add: "Adicionar um bloco", choose: "— Escolher —", saving: "Salvando...", save: "Salvar", saved: "Salvo!", templates: { classique: "Clássico", venteflash: "Venda relâmpago", premium: "Premium" }, types: { breadcrumb: "Trilha de navegação", gallery: "Galeria", title: "Título", price: "Preço", tabs: "Abas (descrição / entrega)", buy_buttons: "Botões de compra", meta: "Metadados (SKU / marca)", badges: "Selos", shipping_info: "Informações de entrega", trust_badge: "Selo de confiança", inventory_status: "Status do estoque", share: "Compartilhamento social", recommendations: "Produtos semelhantes", sticky_atc: "Botão fixo de adicionar ao carrinho" } },
}

type Block = { type: string; enabled: boolean; options?: Record<string, unknown> }

const CATALOG = [
  "breadcrumb",
  "gallery",
  "title",
  "price",
  "tabs",
  "buy_buttons",
  "meta",
  "badges",
  "shipping_info",
  "trust_badge",
  "inventory_status",
  "share",
  "recommendations",
  "sticky_atc",
] as const

const TEMPLATES: Record<"classique" | "venteflash" | "premium", { blocks: Block[] }> = {
  classique: {
    blocks: [
      { type: "gallery", enabled: true },
      { type: "title", enabled: true },
      { type: "price", enabled: true },
      { type: "buy_buttons", enabled: true },
      { type: "tabs", enabled: true },
    ],
  },
  venteflash: {
    blocks: [
      { type: "gallery", enabled: true },
      { type: "title", enabled: true },
      { type: "price", enabled: true },
      { type: "badges", enabled: true },
      { type: "buy_buttons", enabled: true },
      { type: "inventory_status", enabled: true },
      { type: "shipping_info", enabled: true },
      { type: "trust_badge", enabled: true },
    ],
  },
  premium: {
    blocks: [
      { type: "gallery", enabled: true },
      { type: "title", enabled: true },
      { type: "price", enabled: true },
      { type: "buy_buttons", enabled: true },
      { type: "tabs", enabled: true },
      { type: "meta", enabled: true },
      { type: "trust_badge", enabled: true },
      { type: "shipping_info", enabled: true },
    ],
  },
}

const selectClass = "p-2 text-sm border border-gray-200 rounded-md"

const ProductPage = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [content, setContent] = useState<Record<string, any>>({})
  const [locale, setLocale] = useState("fr")
  const shop = useShopLanguages()
  const [layout, setLayout] = useState("split")
  const [blocks, setBlocks] = useState<Block[]>([])
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (shop) setLocale(shop.main)
  }, [shop])

  useEffect(() => {
    // A slower answer for the previous language must not replace this one.
    let current = true
    fetch("/admin/content")
      .then((res) => res.json())
      .then((data) => {
        if (!current) return
        const c = data.content ?? {}
        setContent(c)
        const pp = c[locale]?.productPage
        setLayout(pp?.layout ?? "split")
        setBlocks(pp?.blocks ?? [])
      })
      .catch(() => setError("loadFailed"))
    return () => {
      current = false
    }
  }, [locale])

  const move = (index: number, dir: -1 | 1) => {
    setBlocks((prev) => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      const a = next[index]
      next[index] = next[target]
      next[target] = a
      return next
    })
  }

  const toggle = (index: number) => {
    setBlocks((prev) =>
      prev.map((b, i) => (i === index ? { ...b, enabled: !b.enabled } : b))
    )
  }

  const remove = (index: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== index))
  }

  const add = (type: string) => {
    setBlocks((prev) => [...prev, { type, enabled: true }])
  }

  const applyTemplate = (key: string) => {
    setBlocks(TEMPLATES[key as keyof typeof TEMPLATES].blocks.map((b) => ({ ...b })))
  }

  const handleSave = async () => {
    setLoading(true)
    setSaved(false)
    setError(null)
    try {
      const next = { ...content }
      if (!next[locale]) next[locale] = {}
      next[locale].productPage = { layout, blocks }
      const res = await fetch("/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: next }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? t.saveFailed)
      }
      setContent(next)
      setSaved(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const labelOf = (type: string) => t.types[type as keyof typeof t.types] ?? type

  return (
    <Container className="p-6" style={{ maxWidth: "900px" }}>
      <Heading level="h1">{t.title}</Heading>
      <Text className="text-ui-fg-subtle mt-1 mb-6">
        {t.intro}
      </Text>

      <div className="mb-6">
        <label className="font-medium mr-2">{t.language}</label>
        <select value={locale} onChange={(e) => setLocale(e.target.value)} className={selectClass}>
          {(shop?.all ?? ["fr" as const]).map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_NAMES[l]}
            </option>
          ))}
        </select>
      </div>

      <Container className="p-4 bg-white border border-gray-200 rounded-lg mb-4">
        <Heading level="h2" className="text-base mb-3">
          {t.layout}
        </Heading>
        <select value={layout} onChange={(e) => setLayout(e.target.value)} className={selectClass}>
          <option value="split">{t.split}</option>
          <option value="stacked">{t.stacked}</option>
          <option value="slider">{t.slider}</option>
        </select>
      </Container>

      <Container className="p-4 bg-white border border-gray-200 rounded-lg mb-4">
        <Heading level="h2" className="text-base mb-3">
          {t.templatesTitle}
        </Heading>
        <div className="flex gap-2 flex-wrap">
          {(Object.keys(TEMPLATES) as (keyof typeof TEMPLATES)[]).map((key) => (
            <Button key={key} variant="secondary" onClick={() => applyTemplate(key)}>
              {t.templates[key]}
            </Button>
          ))}
        </div>
      </Container>

      <Container className="p-4 bg-white border border-gray-200 rounded-lg mb-4">
        <Heading level="h2" className="text-base mb-3">
          {t.blocks}
        </Heading>
        {blocks.length === 0 ? (
          <Text>{t.empty}</Text>
        ) : (
          <ul className="space-y-2">
            {blocks.map((block, index) => (
              <li
                key={`${block.type}-${index}`}
                className="flex items-center gap-3 p-2 border border-gray-200 rounded-md bg-white"
              >
                <input
                  type="checkbox"
                  checked={block.enabled}
                  onChange={() => toggle(index)}
                />
                <span className="flex-1 text-sm">{labelOf(block.type)}</span>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                >
                  ↑
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => move(index, 1)}
                  disabled={index === blocks.length - 1}
                >
                  ↓
                </Button>
                <Button
                  variant="danger"
                  size="small"
                  onClick={() => remove(index)}
                >
                  x
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Container>

      <Container className="p-4 bg-white border border-gray-200 rounded-lg mb-4">
        <Heading level="h2" className="text-base mb-3">
          {t.add}
        </Heading>
        <select
          onChange={(e) => {
            if (e.target.value) add(e.target.value)
            e.target.value = ""
          }}
          className={selectClass}
          defaultValue=""
        >
          <option value="">{t.choose}</option>
          {CATALOG.map((type) => (
            <option key={type} value={type}>
              {t.types[type]}
            </option>
          ))}
        </select>
      </Container>

      <div className="flex items-center gap-4">
        <Button
          variant="primary"
          isLoading={loading}
          onClick={handleSave}
        >
          {loading ? t.saving : t.save}
        </Button>
        {saved && <Text className="text-emerald-600">{t.saved}</Text>}
        {error && <Text className="text-red-600">{error === "loadFailed" ? t.loadFailed : error}</Text>}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Page produit / Product page",
  rank: 3,
})

export default ProductPage
