import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import type { MinimogSection } from "../../../utils/default-content"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { loadFailed: "Erreur de chargement", invalid: "Section invalide :", saveFailed: "Erreur lors de la sauvegarde", title: "Thème / Boutique en ligne", intro: "Activez, désactivez, réordonnez et personnalisez les sections de la page d'accueil Minimog.", assistant: "Assistant IA", loading: "Chargement...", save: "Sauvegarder", add: "Ajouter une section", saved: "Sauvegarde réussie.", enabled: "Actif", design: "Style", example: "ex : default, slider", settings: "Réglages (JSON)", del: "Supprimer", types: { header: "En-tête", slider: "Diaporama", bannerWithSlider: "Bannière avec diaporama", featured: "Collection à la une", promo: "Promotion défilante", footer: "Pied de page", placeholder: "Bloc vide" } },
  en: { loadFailed: "Loading error", invalid: "Invalid section:", saveFailed: "Could not save", title: "Theme / Online store", intro: "Enable, disable, reorder and customize the sections of the Minimog home page.", assistant: "AI assistant", loading: "Loading...", save: "Save", add: "Add a section", saved: "Saved successfully.", enabled: "Enabled", design: "Design", example: "e.g. default, slider", settings: "Settings (JSON)", del: "Delete", types: { header: "Header", slider: "Slider", bannerWithSlider: "Banner with slider", featured: "Featured collection", promo: "Scrolling promotion", footer: "Footer", placeholder: "Placeholder" } },
  de: { loadFailed: "Fehler beim Laden", invalid: "Ungültiger Abschnitt:", saveFailed: "Fehler beim Speichern", title: "Theme / Onlineshop", intro: "Abschnitte der Minimog-Startseite aktivieren, deaktivieren, neu anordnen und anpassen.", assistant: "KI-Assistent", loading: "Wird geladen...", save: "Speichern", add: "Abschnitt hinzufügen", saved: "Erfolgreich gespeichert.", enabled: "Aktiv", design: "Design", example: "z. B. default, slider", settings: "Einstellungen (JSON)", del: "Löschen", types: { header: "Kopfzeile", slider: "Slider", bannerWithSlider: "Banner mit Slider", featured: "Ausgewählte Kollektion", promo: "Laufende Werbeleiste", footer: "Fußzeile", placeholder: "Platzhalter" } },
  es: { loadFailed: "Error al cargar", invalid: "Sección no válida:", saveFailed: "Error al guardar", title: "Tema / Tienda en línea", intro: "Active, desactive, reordene y personalice las secciones de la página de inicio Minimog.", assistant: "Asistente de IA", loading: "Cargando...", save: "Guardar", add: "Añadir una sección", saved: "Guardado correctamente.", enabled: "Activa", design: "Diseño", example: "ej.: default, slider", settings: "Ajustes (JSON)", del: "Eliminar", types: { header: "Cabecera", slider: "Carrusel", bannerWithSlider: "Banner con carrusel", featured: "Colección destacada", promo: "Promoción deslizante", footer: "Pie de página", placeholder: "Bloque vacío" } },
  pt: { loadFailed: "Erro ao carregar", invalid: "Seção inválida:", saveFailed: "Erro ao salvar", title: "Tema / Loja on-line", intro: "Ative, desative, reordene e personalize as seções da página inicial Minimog.", assistant: "Assistente de IA", loading: "Carregando...", save: "Salvar", add: "Adicionar uma seção", saved: "Salvo com sucesso.", enabled: "Ativa", design: "Design", example: "ex.: default, slider", settings: "Configurações (JSON)", del: "Excluir", types: { header: "Cabeçalho", slider: "Carrossel", bannerWithSlider: "Banner com carrossel", featured: "Coleção em destaque", promo: "Promoção rolante", footer: "Rodapé", placeholder: "Bloco vazio" } },
}

type ThemeData = {
  minimog: {
    sections: MinimogSection[]
    sectionOrder: string[]
  }
}

const selectClass = "w-full mt-1 px-2 py-1 text-sm border border-gray-200 rounded-md bg-white"
const inputClass = "w-full mt-1 px-2 py-1 text-sm border border-gray-200 rounded-md"
const textareaClass = "w-full mt-1 px-2 py-1 text-sm border border-gray-200 rounded-md font-mono text-xs"

const ThemeEditor = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const navigate = useNavigate()
  const [sections, setSections] = useState<MinimogSection[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetch("/admin/theme/sections?locale=fr")
      .then((res) => (res.ok ? res.json() : Promise.reject("loadFailed")))
      .then((data: ThemeData) => {
        const ordered = (data.minimog.sectionOrder ?? data.minimog.sections.map((s) => s.id) ?? [])
        const sectionMap = new Map(data.minimog.sections.map((s) => [s.id, s]))
        setSections(ordered.map((id) => sectionMap.get(id)!).filter(Boolean))
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message ?? String(err))
        setLoading(false)
      })
  }, [])

  const updateSection = (index: number, patch: Partial<MinimogSection>) => {
    setSections((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  const updateSettings = (index: number, raw: string) => {
    try {
      const parsed = JSON.parse(raw)
      updateSection(index, { settings: parsed })
      setError(null)
    } catch {
      // silently ignore while typing; validate on save
    }
  }

  const move = (index: number, dir: -1 | 1) => {
    if (index + dir < 0 || index + dir >= sections.length) return
    setSections((prev) => {
      const next = [...prev]
      const a = next[index]
      next[index] = next[index + dir]
      next[index + dir] = a
      return next
    })
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      for (const s of sections) {
        if (!s.id || !s.type) throw new Error(`${t.invalid} ${JSON.stringify(s)}`)
      }
      const res = await fetch("/admin/theme/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: "fr",
          minimog: { sections, sectionOrder: sections.map((s) => s.id) },
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? t.saveFailed)
      setSuccess(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container className="p-6" style={{ maxWidth: "1100px" }}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <Heading level="h1">{t.title}</Heading>
          <Text className="text-ui-fg-subtle mt-1">
            {t.intro}
          </Text>
        </div>
        <Button variant="secondary" onClick={() => navigate("/theme/ai")}>
          {t.assistant}
        </Button>
      </div>

      {loading && <Text>{t.loading}</Text>}

      {!loading && (
        <>
          <div className="flex gap-2 mb-4">
            <Button variant="primary" isLoading={saving} onClick={save}>
              {t.save}
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                setSections((prev) => [
                  ...prev,
                  {
                    id: `section-${Date.now()}`,
                    type: "placeholder",
                    enabled: true,
                    settings: {},
                  },
                ])
              }
            >
              {t.add}
            </Button>
          </div>

          {error && <Text className="text-red-600 mb-4">{error === "loadFailed" ? t.loadFailed : error}</Text>}
          {success && <Text className="text-emerald-600 mb-4">{t.saved}</Text>}

          <div className="space-y-4">
            {sections.map((section, index) => (
              <Container
                key={section.id}
                className="p-4 bg-white border border-gray-200 rounded-lg"
              >
                <div className="grid grid-cols-12 gap-4 items-start">
                  <div className="col-span-2">
                    <label className="text-sm font-medium text-ui-fg-subtle">ID</label>
                    <input
                      value={section.id}
                      onChange={(e) => updateSection(index, { id: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium text-ui-fg-subtle">Type</label>
                    <select
                      value={section.type}
                      onChange={(e) => updateSection(index, { type: e.target.value })}
                      className={selectClass}
                    >
                      <option value="header">{t.types.header}</option>
                      <option value="slider">{t.types.slider}</option>
                      <option value="banner-with-slider">{t.types.bannerWithSlider}</option>
                      <option value="featured-collection">{t.types.featured}</option>
                      <option value="scrolling-promotion">{t.types.promo}</option>
                      <option value="footer">{t.types.footer}</option>
                      <option value="placeholder">{t.types.placeholder}</option>
                    </select>
                  </div>
                  <div className="col-span-1">
                    <label className="text-sm font-medium text-ui-fg-subtle">{t.enabled}</label>
                    <input
                      type="checkbox"
                      checked={section.enabled !== false}
                      onChange={(e) => updateSection(index, { enabled: e.target.checked })}
                      className="mt-2 w-5 h-5"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium text-ui-fg-subtle">{t.design}</label>
                    <input
                      value={section.design ?? ""}
                      onChange={(e) => updateSection(index, { design: e.target.value })}
                      placeholder={t.example}
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-5">
                    <label className="text-sm font-medium text-ui-fg-subtle">{t.settings}</label>
                    <textarea
                      value={JSON.stringify(section.settings ?? {}, null, 2)}
                      onChange={(e) => updateSettings(index, e.target.value)}
                      rows={4}
                      className={textareaClass}
                    />
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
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
                    disabled={index === sections.length - 1}
                  >
                    ↓
                  </Button>
                  <Button
                    variant="danger"
                    size="small"
                    onClick={() =>
                      setSections((prev) => prev.filter((_, i) => i !== index))
                    }
                  >
                    {t.del}
                  </Button>
                </div>
              </Container>
            ))}
          </div>
        </>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Thème / Theme",
  rank: 4,
})

export default ThemeEditor
