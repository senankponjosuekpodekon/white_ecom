import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import { AiGenerateButton } from "../../../components/ai-generate-button"
import { pick } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"
import { LANGUAGE_NAMES, useShopLanguages } from "../../../lib/use-shop-languages"

const TEXT = {
  fr: { loadFailed: "Impossible de charger le contenu", saveFailed: "Erreur lors de la sauvegarde", loading: "Chargement...", title: "SEO global", intro: "Balises meta, modèle de titre et mots-clés par langue.", language: "Langue", titleTemplate: "Modèle de titre", description: "Description", descriptionPlaceholder: "Description du site affichée dans les moteurs de recherche.", genDescription: "Générer description", keywords: "Mots-clés", keywordsPlaceholder: "boutique, e-commerce, produits", genKeywords: "Générer mots-clés", save: "Enregistrer", back: "Retour", saved: "Enregistré." },
  en: { loadFailed: "Could not load the content", saveFailed: "Could not save", loading: "Loading...", title: "Global SEO", intro: "Meta tags, title template and keywords per language.", language: "Language", titleTemplate: "Title template", description: "Description", descriptionPlaceholder: "Site description shown in search engines.", genDescription: "Generate description", keywords: "Keywords", keywordsPlaceholder: "store, e-commerce, products", genKeywords: "Generate keywords", save: "Save", back: "Back", saved: "Saved." },
  de: { loadFailed: "Inhalt konnte nicht geladen werden", saveFailed: "Fehler beim Speichern", loading: "Wird geladen...", title: "Globales SEO", intro: "Meta-Tags, Titelvorlage und Keywords je Sprache.", language: "Sprache", titleTemplate: "Titelvorlage", description: "Beschreibung", descriptionPlaceholder: "Website-Beschreibung, die in Suchmaschinen angezeigt wird.", genDescription: "Beschreibung erzeugen", keywords: "Keywords", keywordsPlaceholder: "Shop, E-Commerce, Produkte", genKeywords: "Keywords erzeugen", save: "Speichern", back: "Zurück", saved: "Gespeichert." },
  es: { loadFailed: "No se pudo cargar el contenido", saveFailed: "Error al guardar", loading: "Cargando...", title: "SEO global", intro: "Metaetiquetas, plantilla de título y palabras clave por idioma.", language: "Idioma", titleTemplate: "Plantilla de título", description: "Descripción", descriptionPlaceholder: "Descripción del sitio que se muestra en los buscadores.", genDescription: "Generar descripción", keywords: "Palabras clave", keywordsPlaceholder: "tienda, comercio electrónico, productos", genKeywords: "Generar palabras clave", save: "Guardar", back: "Volver", saved: "Guardado." },
  pt: { loadFailed: "Não foi possível carregar o conteúdo", saveFailed: "Erro ao salvar", loading: "Carregando...", title: "SEO global", intro: "Meta tags, modelo de título e palavras-chave por idioma.", language: "Idioma", titleTemplate: "Modelo de título", description: "Descrição", descriptionPlaceholder: "Descrição do site exibida nos buscadores.", genDescription: "Gerar descrição", keywords: "Palavras-chave", keywordsPlaceholder: "loja, e-commerce, produtos", genKeywords: "Gerar palavras-chave", save: "Salvar", back: "Voltar", saved: "Salvo." },
}

const defaultSite = {
  description: "",
  keywords: "",
  titleTemplate: "%s",
}

const SeoSettings = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const navigate = useNavigate()
  const [content, setContent] = useState<Record<string, any>>({})
  const [activeLocale, setActiveLocale] = useState<string>("fr")
  const shop = useShopLanguages()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  useEffect(() => {
    if (shop) setActiveLocale(shop.main)
  }, [shop])

  useEffect(() => {
    setLoading(true)
    fetch("/admin/content")
      .then((res) => (res.ok ? res.json() : Promise.reject("loadFailed")))
      .then((data) => {
        setContent(data.content ?? {})
      })
      .catch(() => setError("loadFailed"))
      .finally(() => setLoading(false))
  }, [])

  const site = (content[activeLocale]?.site ?? defaultSite) as {
    description?: string
    keywords?: string
    titleTemplate?: string
  }

  const setSiteField = (field: string, value: string) => {
    setContent((prev) => {
      const next = { ...prev }
      if (!next[activeLocale]) next[activeLocale] = {}
      next[activeLocale] = {
        ...next[activeLocale],
        site: { ...next[activeLocale].site, [field]: value },
      }
      return next
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      const res = await fetch("/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? t.saveFailed)
      }
      setSaved(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const styles = {
    label: { display: "block", marginBottom: "0.25rem", fontWeight: 500 } as React.CSSProperties,
    input: {
      width: "100%",
      padding: "0.5rem",
      border: "1px solid #e5e7eb",
      borderRadius: "6px",
      marginBottom: "1rem",
    } as React.CSSProperties,
    textarea: {
      width: "100%",
      padding: "0.5rem",
      border: "1px solid #e5e7eb",
      borderRadius: "6px",
      minHeight: "80px",
      marginBottom: "1rem",
    } as React.CSSProperties,
  }

  if (loading) {
    return (
      <Container className="p-6">
        <Text>{t.loading}</Text>
      </Container>
    )
  }

  return (
    <Container className="p-6" style={{ maxWidth: "700px" }}>
      <div className="mb-4">
        <Heading level="h1">{t.title}</Heading>
        <Text className="text-ui-fg-subtle mt-1">
          {t.intro}
        </Text>
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <label style={styles.label}>{t.language}</label>
        <select
          value={activeLocale}
          onChange={(e) => setActiveLocale(e.target.value)}
          style={styles.input}
        >
          {(shop?.all ?? ["fr" as const]).map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_NAMES[l]}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={handleSave}>
        <label style={styles.label}>{t.titleTemplate}</label>
        <input
          style={styles.input}
          value={site.titleTemplate ?? "%s"}
          onChange={(e) => setSiteField("titleTemplate", e.target.value)}
          placeholder="%s | White Shop"
        />

        <label style={styles.label}>{t.description}</label>
        <textarea
          style={styles.textarea}
          value={site.description ?? ""}
          onChange={(e) => setSiteField("description", e.target.value)}
          placeholder={t.descriptionPlaceholder}
        />
        <AiGenerateButton
          type="description"
          prompt={site.titleTemplate ?? "Boutique en ligne"}
          system="You are an SEO expert. Write a concise website meta description (max 160 characters). Return only the description, no commentary."
          label={t.genDescription}
          onResult={(text) => setSiteField("description", text.slice(0, 160))}
          onError={setAiError}
        />

        <label style={styles.label}>{t.keywords}</label>
        <input
          style={styles.input}
          value={site.keywords ?? ""}
          onChange={(e) => setSiteField("keywords", e.target.value)}
          placeholder={t.keywordsPlaceholder}
        />
        <AiGenerateButton
          type="description"
          prompt={site.titleTemplate ?? "Boutique en ligne"}
          system="You are an SEO expert. Suggest 5 to 10 relevant keywords separated by commas. Return only the comma-separated list, no commentary."
          label={t.genKeywords}
          onResult={(text) => setSiteField("keywords", text)}
          onError={setAiError}
        />

        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" isLoading={saving}>
            {t.save}
          </Button>
          <Button variant="secondary" type="button" onClick={() => navigate("/theme")}>
            {t.back}
          </Button>
        </div>

        {saved && <Text className="text-emerald-600 mt-2">{t.saved}</Text>}
        {error && <Text className="text-red-600 mt-2">{error === "loadFailed" ? t.loadFailed : error}</Text>}
        {aiError && <Text className="text-red-600 mt-2">{aiError}</Text>}
      </form>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "SEO",
  rank: 6,
})

export default SeoSettings
