import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { loadFailed: "Impossible de charger le contenu", badSlug: "Slug invalide (minuscules, chiffres, tirets)", saveFailed: "Sauvegarde impossible", saved: "Contenu sauvegardé.", title: "Pages", intro: "Constructeur de pages : composez des pages par blocs, servies sous", locale: "Langue du contenu", saving: "Sauvegarde…", save: "Sauvegarder", newSlug: "Nouveau slug", slugExample: "a-propos", select: "Sélectionnez ou créez une page.", pageTitle: "Titre de la page", sections: "Sections", up: "Monter", down: "Descendre", del: "Supprimer", heading: "Titre", subtitle: "Sous-titre", text: "Texte", imageUrl: "URL image", ctaLabel: "Libellé CTA", ctaHref: "Lien CTA", category: "Handle de catégorie (optionnel)", limit: "Limite", add: "Ajouter :", type: "— type —", deletePage: "Supprimer la page", types: { hero: "Bannière principale", text: "Texte", image: "Image", cta: "Appel à l'action", products: "Produits" } },
  en: { loadFailed: "Could not load the content", badSlug: "Invalid slug (lowercase letters, digits, hyphens)", saveFailed: "Could not save", saved: "Content saved.", title: "Pages", intro: "Page builder: build pages from blocks, served at", locale: "Content language", saving: "Saving…", save: "Save", newSlug: "New slug", slugExample: "about-us", select: "Select or create a page.", pageTitle: "Page title", sections: "Sections", up: "Move up", down: "Move down", del: "Delete", heading: "Title", subtitle: "Subtitle", text: "Text", imageUrl: "Image URL", ctaLabel: "Button label", ctaHref: "Button link", category: "Category handle (optional)", limit: "Limit", add: "Add:", type: "— type —", deletePage: "Delete page", types: { hero: "Hero", text: "Text", image: "Image", cta: "Call to action", products: "Products" } },
  de: { loadFailed: "Inhalt konnte nicht geladen werden", badSlug: "Ungültiger Slug (Kleinbuchstaben, Ziffern, Bindestriche)", saveFailed: "Speichern nicht möglich", saved: "Inhalt gespeichert.", title: "Seiten", intro: "Seitenbaukasten: Stellen Sie Seiten aus Blöcken zusammen, erreichbar unter", locale: "Sprache des Inhalts", saving: "Wird gespeichert…", save: "Speichern", newSlug: "Neuer Slug", slugExample: "ueber-uns", select: "Wählen oder erstellen Sie eine Seite.", pageTitle: "Seitentitel", sections: "Abschnitte", up: "Nach oben", down: "Nach unten", del: "Löschen", heading: "Titel", subtitle: "Untertitel", text: "Text", imageUrl: "Bild-URL", ctaLabel: "Button-Text", ctaHref: "Button-Link", category: "Kategorie-Handle (optional)", limit: "Anzahl", add: "Hinzufügen:", type: "— Typ —", deletePage: "Seite löschen", types: { hero: "Hero-Banner", text: "Text", image: "Bild", cta: "Call-to-Action", products: "Produkte" } },
  es: { loadFailed: "No se pudo cargar el contenido", badSlug: "Slug no válido (minúsculas, cifras, guiones)", saveFailed: "No se pudo guardar", saved: "Contenido guardado.", title: "Páginas", intro: "Constructor de páginas: componga páginas por bloques, publicadas en", locale: "Idioma del contenido", saving: "Guardando…", save: "Guardar", newSlug: "Nuevo slug", slugExample: "quienes-somos", select: "Seleccione o cree una página.", pageTitle: "Título de la página", sections: "Secciones", up: "Subir", down: "Bajar", del: "Eliminar", heading: "Título", subtitle: "Subtítulo", text: "Texto", imageUrl: "URL de la imagen", ctaLabel: "Texto del botón", ctaHref: "Enlace del botón", category: "Handle de categoría (opcional)", limit: "Límite", add: "Añadir:", type: "— tipo —", deletePage: "Eliminar la página", types: { hero: "Banner principal", text: "Texto", image: "Imagen", cta: "Llamada a la acción", products: "Productos" } },
  pt: { loadFailed: "Não foi possível carregar o conteúdo", badSlug: "Slug inválido (minúsculas, números, hifens)", saveFailed: "Não foi possível salvar", saved: "Conteúdo salvo.", title: "Páginas", intro: "Construtor de páginas: monte páginas com blocos, publicadas em", locale: "Idioma do conteúdo", saving: "Salvando…", save: "Salvar", newSlug: "Novo slug", slugExample: "quem-somos", select: "Selecione ou crie uma página.", pageTitle: "Título da página", sections: "Seções", up: "Mover para cima", down: "Mover para baixo", del: "Excluir", heading: "Título", subtitle: "Subtítulo", text: "Texto", imageUrl: "URL da imagem", ctaLabel: "Texto do botão", ctaHref: "Link do botão", category: "Handle da categoria (opcional)", limit: "Limite", add: "Adicionar:", type: "— tipo —", deletePage: "Excluir a página", types: { hero: "Banner principal", text: "Texto", image: "Imagem", cta: "Chamada para ação", products: "Produtos" } },
}

type Section = {
  type: string
  title?: string
  subtitle?: string
  text?: string
  image?: string
  ctaLabel?: string
  ctaHref?: string
  categoryHandle?: string
  limit?: number
}

type PageDef = { title?: string; sections: Section[] }
type Content = Record<string, { pages?: Record<string, PageDef> } & Record<string, unknown>>

const LOCALES = ["fr", "en"]
const SECTION_TYPES = ["hero", "text", "image", "cta", "products"] as const

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.4rem",
  fontSize: "13px",
  border: "1px solid #e5e7eb",
  borderRadius: "6px",
}

const Pages = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [content, setContent] = useState<Content>({})
  const [locale, setLocale] = useState("fr")
  const [selected, setSelected] = useState<string | null>(null)
  const [newSlug, setNewSlug] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = () => {
    fetch("/admin/content")
      .then((res) => res.json())
      .then((data) => setContent(data.content ?? {}))
      .catch(() => setError("loadFailed"))
  }

  useEffect(() => {
    load()
  }, [])

  const pages = content[locale]?.pages ?? {}
  const page = selected ? pages[selected] : null

  const updateContent = (next: Content) => setContent({ ...next })

  const setPage = (slug: string, def: PageDef | null) => {
    const next: Content = {
      ...content,
      [locale]: {
        ...(content[locale] ?? {}),
        pages: { ...pages },
      },
    }
    if (def === null) {
      delete next[locale].pages![slug]
      if (selected === slug) setSelected(null)
    } else {
      next[locale].pages![slug] = def
    }
    updateContent(next)
  }

  const addPage = () => {
    const slug = newSlug.trim().toLowerCase()
    if (!/^[a-z0-9-]+$/.test(slug)) {
      setError(t.badSlug)
      return
    }
    setPage(slug, { title: slug, sections: [] })
    setSelected(slug)
    setNewSlug("")
    setError(null)
  }

  const updateSection = (index: number, patch: Partial<Section>) => {
    if (!selected || !page) return
    const sections = page.sections.map((s, i) =>
      i === index ? { ...s, ...patch } : s
    )
    setPage(selected, { ...page, sections })
  }

  const moveSection = (index: number, dir: -1 | 1) => {
    if (!selected || !page) return
    const target = index + dir
    if (target < 0 || target >= page.sections.length) return
    const sections = [...page.sections]
    const [item] = sections.splice(index, 1)
    sections.splice(target, 0, item)
    setPage(selected, { ...page, sections })
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch("/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? t.saveFailed)
      setNotice(t.saved)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const field = (
    label: string,
    value: string | undefined,
    onChange: (v: string) => void,
    textarea = false
  ) => (
    <div style={{ marginBottom: "0.5rem" }}>
      <label style={{ display: "block", fontSize: "12px", color: "#6b7280" }}>
        {label}
      </label>
      {textarea ? (
        <textarea
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
          style={inputStyle}
        />
      ) : (
        <input
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        />
      )}
    </div>
  )

  return (
    <div style={{ padding: "2rem", maxWidth: "900px" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>{t.title}</h1>
      <p style={{ marginBottom: "1.5rem", color: "#666" }}>
        {t.intro}{" "}
        <code>/&lt;locale&gt;/p/&lt;slug&gt;</code>.
      </p>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem", alignItems: "center" }}>
        <label htmlFor="pages-locale">{t.locale}</label>
        <select
          id="pages-locale"
          value={locale}
          onChange={(e) => {
            setLocale(e.target.value)
            setSelected(null)
          }}
          style={inputStyle}
        >
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <button
          onClick={save}
          disabled={saving}
          style={{
            padding: "0.4rem 1rem",
            background: "#111827",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          {saving ? t.saving : t.save}
        </button>
        {notice && <span style={{ color: "#16a34a" }}>{notice}</span>}
        {error && <span style={{ color: "#dc2626" }}>{error === "loadFailed" ? t.loadFailed : error}</span>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "1.5rem" }}>
        <div>
          <h2 style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>{t.title} ({locale})</h2>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {Object.keys(pages).map((slug) => (
              <li key={slug} style={{ marginBottom: "0.25rem" }}>
                <button
                  onClick={() => setSelected(slug)}
                  style={{
                    ...inputStyle,
                    textAlign: "left",
                    cursor: "pointer",
                    background: slug === selected ? "#e0f2fe" : "white",
                  }}
                >
                  /{slug}
                </button>
              </li>
            ))}
          </ul>
          <div style={{ display: "flex", gap: "0.25rem", marginTop: "0.75rem" }}>
            <input
              aria-label={t.newSlug}
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              placeholder={t.slugExample}
              style={{ ...inputStyle, flex: 1 }}
            />
            <button onClick={addPage} style={{ ...inputStyle, cursor: "pointer" }}>
              +
            </button>
          </div>
        </div>

        <div>
          {!page || !selected ? (
            <p style={{ color: "#6b7280" }}>{t.select}</p>
          ) : (
            <div>
              {field(
                t.pageTitle,
                page.title,
                (v) => setPage(selected, { ...page, title: v })
              )}
              <h3 style={{ fontSize: "1rem", margin: "1rem 0 0.5rem" }}>
                {t.sections} ({page.sections.length})
              </h3>
              {page.sections.map((section, i) => (
                <div
                  key={i}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "6px",
                    padding: "0.75rem",
                    marginBottom: "0.75rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.5rem",
                    }}
                  >
                    <strong>{t.types[section.type as keyof typeof t.types] ?? section.type}</strong>
                    <span style={{ display: "flex", gap: "0.25rem" }}>
                      <button onClick={() => moveSection(i, -1)} aria-label={t.up} style={{ cursor: "pointer" }}>
                        ↑
                      </button>
                      <button onClick={() => moveSection(i, 1)} aria-label={t.down} style={{ cursor: "pointer" }}>
                        ↓
                      </button>
                      <button
                        aria-label={t.del}
                        onClick={() =>
                          setPage(selected, {
                            ...page,
                            sections: page.sections.filter((_, j) => j !== i),
                          })
                        }
                        style={{ cursor: "pointer", color: "#b91c1c" }}
                      >
                        ✕
                      </button>
                    </span>
                  </div>
                  {field(t.heading, section.title, (v) => updateSection(i, { title: v }))}
                  {(section.type === "hero" || section.type === "cta") &&
                    field(t.subtitle, section.subtitle, (v) =>
                      updateSection(i, { subtitle: v })
                    )}
                  {section.type === "text" &&
                    field(t.text, section.text, (v) => updateSection(i, { text: v }), true)}
                  {section.type === "image" &&
                    field(t.imageUrl, section.image, (v) => updateSection(i, { image: v }))}
                  {(section.type === "hero" || section.type === "cta") && (
                    <>
                      {field(t.ctaLabel, section.ctaLabel, (v) =>
                        updateSection(i, { ctaLabel: v })
                      )}
                      {field(t.ctaHref, section.ctaHref, (v) =>
                        updateSection(i, { ctaHref: v })
                      )}
                    </>
                  )}
                  {section.type === "products" && (
                    <>
                      {field(t.category, section.categoryHandle, (v) =>
                        updateSection(i, { categoryHandle: v })
                      )}
                      {field(t.limit, String(section.limit ?? ""), (v) =>
                        updateSection(i, { limit: Number(v) || undefined })
                      )}
                    </>
                  )}
                </div>
              ))}
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <label htmlFor="new-section-type">{t.add}</label>
                <select
                  id="new-section-type"
                  defaultValue=""
                  onChange={(e) => {
                    const type = e.target.value
                    if (!type || !selected || !page) return
                    setPage(selected, {
                      ...page,
                      sections: [...page.sections, { type }],
                    })
                    e.target.value = ""
                  }}
                  style={{ ...inputStyle, width: "auto" }}
                >
                  <option value="">{t.type}</option>
                  {SECTION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {t.types[type]}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setPage(selected, null)}
                  style={{ ...inputStyle, width: "auto", color: "#b91c1c", cursor: "pointer" }}
                >
                  {t.deletePage}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Pages",
  rank: 3,
})

export default Pages
