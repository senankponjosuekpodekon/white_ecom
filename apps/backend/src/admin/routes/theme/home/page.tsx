import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import { pick } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"
import { LANGUAGE_NAMES, useShopLanguages } from "../../../lib/use-shop-languages"

const TEXT = {
  fr: { loadFailed: "Impossible de charger le contenu", badJson: "Options JSON invalides :", saveFailed: "Erreur lors de la sauvegarde", title: "Page d'accueil", intro: "Configurez les sections de la page d'accueil (inspiré de Shopify).", language: "Langue :", templatesTitle: "Modèles", sections: "Sections", empty: "Aucune section. Ajoutez-en ci-dessous.", options: "Options", apply: "Appliquer les options", add: "Ajouter une section", choose: "— Choisir —", saving: "Sauvegarde...", save: "Sauvegarder", saved: "Sauvegardé !", templates: { classique: "Classique", vitrine: "Vitrine (type Pellet Salamanca)" }, types: { hero: "Bannière principale (diaporama)", marquee: "Bandeau défilant", collections: "Collections", featured_products: "Produits vedettes", features: "Avantages", value_proposition: "Proposition de valeur", social_proof: "Preuve sociale", cta: "Appel à l'action" } },
  en: { loadFailed: "Could not load the content", badJson: "Invalid JSON options:", saveFailed: "Could not save", title: "Home page", intro: "Set up the sections of the home page (inspired by Shopify).", language: "Language:", templatesTitle: "Templates", sections: "Sections", empty: "No sections. Add some below.", options: "Options", apply: "Apply options", add: "Add a section", choose: "— Choose —", saving: "Saving...", save: "Save", saved: "Saved!", templates: { classique: "Classic", vitrine: "Showcase (Pellet Salamanca style)" }, types: { hero: "Hero (slideshow)", marquee: "Scrolling banner", collections: "Collections", featured_products: "Featured products", features: "Benefits", value_proposition: "Value proposition", social_proof: "Social proof", cta: "Call to action" } },
  de: { loadFailed: "Inhalt konnte nicht geladen werden", badJson: "Ungültige JSON-Optionen:", saveFailed: "Fehler beim Speichern", title: "Startseite", intro: "Richten Sie die Abschnitte der Startseite ein (von Shopify inspiriert).", language: "Sprache:", templatesTitle: "Vorlagen", sections: "Abschnitte", empty: "Keine Abschnitte. Fügen Sie unten welche hinzu.", options: "Optionen", apply: "Optionen anwenden", add: "Abschnitt hinzufügen", choose: "— Auswählen —", saving: "Wird gespeichert...", save: "Speichern", saved: "Gespeichert!", templates: { classique: "Klassisch", vitrine: "Schaufenster (Stil Pellet Salamanca)" }, types: { hero: "Hero-Banner (Diashow)", marquee: "Laufband", collections: "Kollektionen", featured_products: "Ausgewählte Produkte", features: "Vorteile", value_proposition: "Nutzenversprechen", social_proof: "Kundenstimmen", cta: "Call-to-Action" } },
  es: { loadFailed: "No se pudo cargar el contenido", badJson: "Opciones JSON no válidas:", saveFailed: "Error al guardar", title: "Página de inicio", intro: "Configure las secciones de la página de inicio (inspirado en Shopify).", language: "Idioma:", templatesTitle: "Plantillas", sections: "Secciones", empty: "No hay secciones. Añada alguna abajo.", options: "Opciones", apply: "Aplicar las opciones", add: "Añadir una sección", choose: "— Elegir —", saving: "Guardando...", save: "Guardar", saved: "¡Guardado!", templates: { classique: "Clásica", vitrine: "Escaparate (estilo Pellet Salamanca)" }, types: { hero: "Banner principal (carrusel)", marquee: "Franja deslizante", collections: "Colecciones", featured_products: "Productos destacados", features: "Ventajas", value_proposition: "Propuesta de valor", social_proof: "Prueba social", cta: "Llamada a la acción" } },
  pt: { loadFailed: "Não foi possível carregar o conteúdo", badJson: "Opções JSON inválidas:", saveFailed: "Erro ao salvar", title: "Página inicial", intro: "Configure as seções da página inicial (inspirado no Shopify).", language: "Idioma:", templatesTitle: "Modelos", sections: "Seções", empty: "Nenhuma seção. Adicione abaixo.", options: "Opções", apply: "Aplicar as opções", add: "Adicionar uma seção", choose: "— Escolher —", saving: "Salvando...", save: "Salvar", saved: "Salvo!", templates: { classique: "Clássico", vitrine: "Vitrine (estilo Pellet Salamanca)" }, types: { hero: "Banner principal (carrossel)", marquee: "Faixa rolante", collections: "Coleções", featured_products: "Produtos em destaque", features: "Vantagens", value_proposition: "Proposta de valor", social_proof: "Prova social", cta: "Chamada para ação" } },
}

type Section = { type: string; enabled: boolean; options?: Record<string, unknown> }

const CATALOG = [
  "hero",
  "marquee",
  "collections",
  "featured_products",
  "features",
  "value_proposition",
  "social_proof",
  "cta",
] as const

const TEMPLATES: Record<"classique" | "vitrine", { sections: Section[] }> = {
  classique: {
    sections: [
      { type: "hero", enabled: true },
      { type: "features", enabled: true },
      { type: "featured_products", enabled: true },
      { type: "cta", enabled: true },
    ],
  },
  vitrine: {
    sections: [
      { type: "hero", enabled: true },
      { type: "marquee", enabled: true },
      { type: "collections", enabled: true },
      { type: "featured_products", enabled: true },
      { type: "featured_products", enabled: true },
      { type: "featured_products", enabled: true },
      { type: "cta", enabled: true },
    ],
  },
}

const selectClass = "p-2 text-sm border border-gray-200 rounded-md"
const fieldClass = "w-full p-2 text-sm border border-gray-200 rounded-md font-mono"

const HomePage = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [content, setContent] = useState<Record<string, any>>({})
  const [locale, setLocale] = useState("fr")
  const shop = useShopLanguages()
  const [sections, setSections] = useState<Section[]>([])
  const [optionsJson, setOptionsJson] = useState("{}")
  const [selected, setSelected] = useState<number>(-1)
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
        setSections(c[locale]?.homePage?.sections ?? [])
      })
      .catch(() => setError("loadFailed"))
    return () => {
      current = false
    }
  }, [locale])

  useEffect(() => {
    if (selected >= 0 && sections[selected]) {
      setOptionsJson(JSON.stringify(sections[selected].options ?? {}, null, 2))
    } else {
      setOptionsJson("{}")
    }
  }, [selected, sections])

  const move = (index: number, dir: -1 | 1) => {
    setSections((prev) => {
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
    setSections((prev) =>
      prev.map((s, i) => (i === index ? { ...s, enabled: !s.enabled } : s))
    )
  }

  const remove = (index: number) => {
    setSections((prev) => prev.filter((_, i) => i !== index))
    setSelected(-1)
  }

  const add = (type: string) => {
    setSections((prev) => [...prev, { type, enabled: true }])
  }

  const applyTemplate = (key: string) => {
    setSections(TEMPLATES[key as keyof typeof TEMPLATES].sections.map((s) => ({ ...s })))
  }

  const saveOptions = () => {
    try {
      const parsed = JSON.parse(optionsJson)
      setSections((prev) =>
        prev.map((s, i) => (i === selected ? { ...s, options: parsed } : s))
      )
      setError(null)
    } catch (e) {
      setError(`${t.badJson} ${(e as Error).message}`)
    }
  }

  const handleSave = async () => {
    setLoading(true)
    setSaved(false)
    setError(null)
    try {
      const next = { ...content }
      if (!next[locale]) next[locale] = {}
      next[locale].homePage = { sections }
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
        <select
          value={locale}
          onChange={(e) => {
            setLocale(e.target.value)
            setSelected(-1)
          }}
          className={selectClass}
        >
          {(shop?.all ?? ["fr" as const]).map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_NAMES[l]}
            </option>
          ))}
        </select>
      </div>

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
          {t.sections}
        </Heading>
        {sections.length === 0 ? (
          <Text>{t.empty}</Text>
        ) : (
          <ul className="space-y-2">
            {sections.map((section, index) => (
              <li
                key={`${section.type}-${index}`}
                className={`flex items-center gap-3 p-2 border border-gray-200 rounded-md cursor-pointer ${
                  selected === index ? "bg-blue-50" : "bg-white"
                }`}
                onClick={() => setSelected(index)}
              >
                <input
                  type="checkbox"
                  checked={section.enabled}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => toggle(index)}
                />
                <span className="flex-1 text-sm">{labelOf(section.type)}</span>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={(e) => { e.stopPropagation(); move(index, -1) }}
                  disabled={index === 0}
                >
                  ↑
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={(e) => { e.stopPropagation(); move(index, 1) }}
                  disabled={index === sections.length - 1}
                >
                  ↓
                </Button>
                <Button
                  variant="danger"
                  size="small"
                  onClick={(e) => { e.stopPropagation(); remove(index) }}
                >
                  x
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Container>

      {selected >= 0 && sections[selected] && (
        <Container className="p-4 bg-white border border-gray-200 rounded-lg mb-4">
          <Heading level="h2" className="text-base mb-3">
            {t.options} ({labelOf(sections[selected].type)})
          </Heading>
          <textarea
            value={optionsJson}
            onChange={(e) => setOptionsJson(e.target.value)}
            rows={6}
            className={fieldClass}
          />
          <Button
            variant="secondary"
            className="mt-2"
            onClick={saveOptions}
          >
            {t.apply}
          </Button>
        </Container>
      )}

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
  label: "Page d'accueil / Home page",
  rank: 2,
})

export default HomePage
