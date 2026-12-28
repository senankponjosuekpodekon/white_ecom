import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import { defaultContent } from "../../../../utils/default-content"
import { AiGenerateButton } from "../../../components/ai-generate-button"
import { LANGS, type Lang } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"
import { useShopLanguages } from "../../../lib/use-shop-languages"

// Keyed by the French wording used in the definitions below.
const WORDS: Record<string, Record<Exclude<Lang, "fr">, string>> = {
  "Marchand": { en: "Merchant", de: "Händler", es: "Comerciante", pt: "Comerciante" },
  "Marque / Nom de la boutique": { en: "Brand / store name", de: "Marke / Shopname", es: "Marca / nombre de la tienda", pt: "Marca / nome da loja" },
  "Titre du site": { en: "Site title", de: "Seitentitel", es: "Título del sitio", pt: "Título do site" },
  "Impossible de charger le contenu": { en: "Could not load the content", de: "Inhalte konnten nicht geladen werden", es: "No se pudo cargar el contenido", pt: "Não foi possível carregar o conteúdo" },
  "Description": { en: "Description", de: "Beschreibung", es: "Descripción", pt: "Descrição" },
  "Mots-clés": { en: "Keywords", de: "Schlüsselwörter", es: "Palabras clave", pt: "Palavras-chave" },
  "Titre": { en: "Title", de: "Titel", es: "Título", pt: "Título" },
  "Générer": { en: "Generate", de: "Erzeugen", es: "Generar", pt: "Gerar" },
  "Boutique en ligne": { en: "Online store", de: "Online-Shop", es: "Tienda en línea", pt: "Loja on-line" },
  "Sous-titre": { en: "Subtitle", de: "Untertitel", es: "Subtítulo", pt: "Subtítulo" },
  "Texte du bouton": { en: "Button text", de: "Schaltflächentext", es: "Texto del botón", pt: "Texto do botão" },
  "Image (URL)": { en: "Image (URL)", de: "Bild (URL)", es: "Imagen (URL)", pt: "Imagem (URL)" },
  "Call to action": { en: "Call to action", de: "Handlungsaufforderung", es: "Llamada a la acción", pt: "Chamada para ação" },
  "Contact": { en: "Contact", de: "Kontakt", es: "Contacto", pt: "Contato" },
  "Email": { en: "Email", de: "E-Mail", es: "Correo", pt: "E-mail" },
  "Téléphone": { en: "Phone", de: "Telefon", es: "Teléfono", pt: "Telefone" },
  "Adresse": { en: "Address", de: "Adresse", es: "Dirección", pt: "Endereço" },
  "Horaires": { en: "Opening hours", de: "Öffnungszeiten", es: "Horario", pt: "Horário" },
  "Politiques": { en: "Policies", de: "Richtlinien", es: "Políticas", pt: "Políticas" },
  "Livraison": { en: "Shipping", de: "Versand", es: "Envío", pt: "Entrega" },
  "Retours": { en: "Returns", de: "Rückgaben", es: "Devoluciones", pt: "Devoluções" },
  "Confidentialité": { en: "Privacy", de: "Datenschutz", es: "Privacidad", pt: "Privacidade" },
  "Légal": { en: "Legal", de: "Rechtliches", es: "Legal", pt: "Jurídico" },
  "Mentions légales": { en: "Legal notice", de: "Impressum", es: "Aviso legal", pt: "Aviso legal" },
  "CGV": { en: "Terms of sale", de: "AGB", es: "Condiciones de venta", pt: "Termos de venda" },
  "Politique de livraison": { en: "Shipping policy", de: "Versandrichtlinie", es: "Política de envío", pt: "Política de entrega" },
  "Politique de retours": { en: "Return policy", de: "Rückgaberichtlinie", es: "Política de devoluciones", pt: "Política de devoluções" },
  "Politique de confidentialité": { en: "Privacy policy", de: "Datenschutzerklärung", es: "Política de privacidad", pt: "Política de privacidade" },
  "Informations légales": { en: "Legal information", de: "Rechtliche Angaben", es: "Información legal", pt: "Informações legais" },
  "Conditions générales de vente": { en: "General terms of sale", de: "Allgemeine Geschäftsbedingungen", es: "Condiciones generales de venta", pt: "Condições gerais de venda" },
  "Contenu & Pages": { en: "Content & pages", de: "Inhalte & Seiten", es: "Contenido y páginas", pt: "Conteúdo e páginas" },
  "Éditez les textes, le SEO, les politiques et le tracking de la boutique.": { en: "Edit the store's texts, SEO, policies and tracking.", de: "Texte, SEO, Richtlinien und Tracking des Shops bearbeiten.", es: "Edite los textos, el SEO, las políticas y el seguimiento de la tienda.", pt: "Edite os textos, o SEO, as políticas e o rastreamento da loja." },
  "Formulaire": { en: "Form", de: "Formular", es: "Formulario", pt: "Formulário" },
  "Aperçu": { en: "Preview", de: "Vorschau", es: "Vista previa", pt: "Pré-visualização" },
  "Langue :": { en: "Language:", de: "Sprache:", es: "Idioma:", pt: "Idioma:" },
  "URL publique": { en: "Public URL", de: "Öffentliche URL", es: "URL pública", pt: "URL pública" },
  "Sauvegarde...": { en: "Saving…", de: "Speichern…", es: "Guardando…", pt: "Salvando…" },
  "Sauvegarder": { en: "Save", de: "Speichern", es: "Guardar", pt: "Salvar" },
  "Sauvegardé !": { en: "Saved!", de: "Gespeichert!", es: "¡Guardado!", pt: "Salvo!" },
  "Rafraîchir": { en: "Refresh", de: "Aktualisieren", es: "Actualizar", pt: "Atualizar" },
  "Impossible de charger le content.json": { en: "Could not load the content", de: "Inhalte konnten nicht geladen werden", es: "No se pudo cargar el contenido", pt: "Não foi possível carregar o conteúdo" },
  "Erreur lors de la sauvegarde": { en: "Saving failed", de: "Speichern fehlgeschlagen", es: "Error al guardar", pt: "Erro ao salvar" },
}

const word = (text: string, lang: Lang) => (lang === "fr" ? text : (WORDS[text]?.[lang] ?? text))

const NAMES: Record<Lang, string> = { fr: "Français", en: "English", de: "Deutsch", es: "Español", pt: "Português" }

const sectionFields = [
  {
    name: "merchant",
    label: "Marchand",
    fields: [{ key: "brand", label: "Marque / Nom de la boutique" }],
  },
  {
    name: "site",
    label: "SEO",
    fields: [
      { key: "titleTemplate", label: "Titre du site" },
      { key: "description", label: "Description", textarea: true },
      { key: "keywords", label: "Mots-clés" },
    ],
  },
  {
    name: "hero",
    label: "Hero",
    fields: [
      {
        key: "title",
        label: "Titre",
        ai: {
          type: "description" as const,
          label: "Générer",
          getPrompt: (c: any, l: string) => c[l]?.merchant?.brand ?? "Online store",
        },
      },
      {
        key: "subtitle",
        label: "Sous-titre",
        textarea: true,
        ai: {
          type: "description" as const,
          label: "Générer",
          system: "You are an e-commerce copywriter. Write a short, engaging hero subtitle (1-2 sentences). Return only the subtitle, no commentary.",
          getPrompt: (c: any, l: string) => c[l]?.hero?.title ?? c[l]?.merchant?.brand ?? "Online store",
        },
      },
      { key: "cta", label: "Texte du bouton" },
      { key: "image", label: "Image (URL)" },
    ],
  },
  {
    name: "cta",
    label: "Call to action",
    fields: [
      {
        key: "title",
        label: "Titre",
        ai: {
          type: "description" as const,
          label: "Générer",
          getPrompt: (c: any, l: string) => c[l]?.hero?.title ?? c[l]?.merchant?.brand ?? "Online store",
        },
      },
      {
        key: "subtitle",
        label: "Sous-titre",
        textarea: true,
        ai: {
          type: "description" as const,
          label: "Générer",
          system: "You are an e-commerce copywriter. Write a short call-to-action paragraph (max 2 sentences). Return only the text, no commentary.",
          getPrompt: (c: any, l: string) => c[l]?.cta?.title ?? c[l]?.merchant?.brand ?? "Online store",
        },
      },
      { key: "button", label: "Texte du bouton" },
    ],
  },
  {
    name: "contact",
    label: "Contact",
    fields: [
      { key: "email", label: "Email" },
      { key: "phone", label: "Téléphone" },
      { key: "address", label: "Adresse" },
      { key: "hours", label: "Horaires" },
    ],
  },
  {
    name: "policies",
    label: "Politiques",
    fields: [
      {
        key: "shipping",
        label: "Livraison",
        textarea: true,
        ai: {
          type: "legal-page" as const,
          label: "Générer",
          getPrompt: () => "Politique de livraison",
          getContext: (c: any, l: string) => `Boutique: ${c[l]?.merchant?.brand ?? ""}, Site: ${c[l]?.siteUrl ?? ""}`,
        },
      },
      {
        key: "returns",
        label: "Retours",
        textarea: true,
        ai: {
          type: "legal-page" as const,
          label: "Générer",
          getPrompt: () => "Politique de retours",
          getContext: (c: any, l: string) => `Boutique: ${c[l]?.merchant?.brand ?? ""}, Site: ${c[l]?.siteUrl ?? ""}`,
        },
      },
      {
        key: "privacy",
        label: "Confidentialité",
        textarea: true,
        ai: {
          type: "legal-page" as const,
          label: "Générer",
          getPrompt: () => "Politique de confidentialité",
          getContext: (c: any, l: string) => `Boutique: ${c[l]?.merchant?.brand ?? ""}, Site: ${c[l]?.siteUrl ?? ""}`,
        },
      },
      {
        key: "legal",
        label: "Légal",
        textarea: true,
        ai: {
          type: "legal-page" as const,
          label: "Générer",
          getPrompt: () => "Informations légales",
          getContext: (c: any, l: string) => `Boutique: ${c[l]?.merchant?.brand ?? ""}, Site: ${c[l]?.siteUrl ?? ""}`,
        },
      },
    ],
  },
  {
    name: "legal",
    label: "Mentions légales",
    fields: [
      {
        key: "mentions",
        label: "Mentions légales",
        textarea: true,
        ai: {
          type: "legal-page" as const,
          label: "Générer",
          getPrompt: () => "Mentions légales",
          getContext: (c: any, l: string) => `Boutique: ${c[l]?.merchant?.brand ?? ""}, Site: ${c[l]?.siteUrl ?? ""}`,
        },
      },
      {
        key: "terms",
        label: "CGV",
        textarea: true,
        ai: {
          type: "legal-page" as const,
          label: "Générer",
          getPrompt: () => "Conditions générales de vente",
          getContext: (c: any, l: string) => `Boutique: ${c[l]?.merchant?.brand ?? ""}, Site: ${c[l]?.siteUrl ?? ""}`,
        },
      },
    ],
  },
  {
    name: "ads",
    label: "Tracking",
    fields: [
      { key: "gtagId", label: "Google Tag ID" },
      { key: "pixelId", label: "Facebook Pixel ID" },
    ],
  },
]

const fieldClass = "w-full p-2 text-sm border border-gray-200 rounded-md"

const ContentEditor = () => {
  const lang = useStoreLang()
  const t = (text: string) => word(text, lang)
  const [content, setContent] = useState<Record<string, any>>(defaultContent as Record<string, any>)
  const [activeLocale, setActiveLocale] = useState<string>("fr")
  const shop = useShopLanguages()
  const [tab, setTab] = useState<"edit" | "preview">("edit")
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  useEffect(() => {
    if (shop) setActiveLocale(shop.main)
  }, [shop])

  useEffect(() => {
    fetch("/admin/content")
      .then((res) => res.json())
      .then((data) => {
        setContent(data.content ?? defaultContent)
      })
      .catch(() => setError("Impossible de charger le contenu"))
  }, [])

  const setString = (locale: string, section: string, key: string, value: string) => {
    setContent((prev) => {
      const next = { ...prev }
      if (!next[locale]) next[locale] = {}
      if (!next[locale][section]) next[locale][section] = {}
      next[locale][section][key] = value
      return next
    })
  }

  const setSiteUrl = (value: string) => {
    setContent((prev) => {
      const next = { ...prev }
      if (!next[activeLocale]) next[activeLocale] = {}
      next[activeLocale].siteUrl = value
      return next
    })
  }

  const handleSave = async () => {
    setLoading(true)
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
        throw new Error(data.error ?? t("Erreur lors de la sauvegarde"))
      }
      setSaved(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const previewUrl =
    (content[activeLocale]?.siteUrl as string) ??
    (content[shop?.main ?? "fr"]?.siteUrl as string) ??
    "http://localhost:8080"

  return (
    <Container className="p-6" style={{ maxWidth: "1100px" }}>
      <Heading level="h1">{t("Contenu & Pages")}</Heading>
      <Text className="text-ui-fg-subtle mt-1 mb-6">
        {t("Éditez les textes, le SEO, les politiques et le tracking de la boutique.")}
      </Text>

      <div className="flex gap-2 mb-6">
        <Button
          variant={tab === "edit" ? "primary" : "secondary"}
          onClick={() => setTab("edit")}
        >
          {t("Formulaire")}
        </Button>
        <Button
          variant={tab === "preview" ? "primary" : "secondary"}
          onClick={() => setTab("preview")}
        >
          {t("Aperçu")}
        </Button>
      </div>

      {tab === "edit" ? (
        <>
          <div className="mb-6">
            <label className="font-medium mr-2">{t("Langue :")}</label>
            <select
              value={activeLocale}
              onChange={(e) => setActiveLocale(e.target.value)}
              className="p-2 text-sm border border-gray-200 rounded-md"
            >
              {LANGS.map((code) => (
                <option key={code} value={code}>{NAMES[code]}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {sectionFields.map((section) => (
              <Container
                key={section.name}
                className="p-4 bg-white border border-gray-200 rounded-lg"
              >
                <Heading level="h2" className="text-base mb-3">
                  {t(section.label)}
                </Heading>
                <div className="flex flex-col gap-3">
                  {section.fields.map((field: any) => (
                    <div key={field.key}>
                      <label className="block text-sm mb-1">
                        {t(field.label)}
                      </label>
                      {field.textarea ? (
                        <textarea
                          value={content[activeLocale]?.[section.name]?.[field.key] ?? ""}
                          onChange={(e) =>
                            setString(activeLocale, section.name, field.key, e.target.value)
                          }
                          rows={4}
                          className={fieldClass}
                        />
                      ) : (
                        <input
                          value={content[activeLocale]?.[section.name]?.[field.key] ?? ""}
                          onChange={(e) =>
                            setString(activeLocale, section.name, field.key, e.target.value)
                          }
                          className={fieldClass}
                        />
                      )}
                      {field.ai && (
                        <div className="mt-2">
                          <AiGenerateButton
                            type={field.ai.type}
                            prompt={field.ai.getPrompt?.(content, activeLocale) ?? ""}
                            context={field.ai.getContext?.(content, activeLocale)}
                            system={field.ai.system}
                            label={t(field.ai.label)}
                            onResult={(text) =>
                              setString(activeLocale, section.name, field.key, text)
                            }
                            onError={setAiError}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Container>
            ))}

            <Container className="p-4 bg-white border border-gray-200 rounded-lg">
              <Heading level="h2" className="text-base mb-3">
                {t("URL publique")}
              </Heading>
              <input
                value={content[activeLocale]?.siteUrl ?? ""}
                onChange={(e) => setSiteUrl(e.target.value)}
                className={fieldClass}
                placeholder="https://votre-boutique.com"
              />
            </Container>
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="primary"
              isLoading={loading}
              onClick={handleSave}
            >
              {loading ? t("Sauvegarde...") : t("Sauvegarder")}
            </Button>
            {saved && <Text className="text-emerald-600">{t("Sauvegardé !")}</Text>}
            {error && <Text className="text-red-600">{t(error)}</Text>}
            {aiError && <Text className="text-red-600">{aiError}</Text>}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <input
              value={previewUrl}
              onChange={() => {}}
              className={fieldClass}
              readOnly
            />
            <Button
              variant="secondary"
              onClick={() => {
                const iframe = document.getElementById("preview-frame") as HTMLIFrameElement
                if (iframe) iframe.src = iframe.src
              }}
            >
              {t("Rafraîchir")}
            </Button>
          </div>
          <iframe
            id="preview-frame"
            src={previewUrl}
            style={{ width: "100%", height: "70vh", border: "1px solid #e5e7eb", borderRadius: "8px" }}
          />
        </div>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Contenu / Content",
  rank: 4,
})

export default ContentEditor
