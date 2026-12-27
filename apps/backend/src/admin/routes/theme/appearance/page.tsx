import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LANGS, pick } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"
import { LANGUAGE_NAMES } from "../../../lib/use-shop-languages"

const TEXT = {
  fr: { loadFailed: "Impossible de charger la configuration", saveFailed: "Erreur lors de la sauvegarde", title: "Apparence et marque", intro: "Configurez l'identité de la boutique : nom, logo, couleurs, typographie, langues et URL.", name: "Nom de la boutique", logo: "URL du logo", color: "Couleur principale", font: "Police", language: "Langue par défaut", languages: "Langues prises en charge (séparées par des virgules)", preset: "Style graphique", modern: "Moderne", minimal: "Minimal", corporate: "Entreprise", playful: "Ludique", siteUrl: "URL publique du site", siteExample: "https://votre-boutique.com", model: "Modèle économique", modelHelp: "Ce choix active ou désactive certaines fonctionnalités (livraison, stocks, abonnements, etc.).", currency: "Devise par défaut", currencies: "Devises prises en charge (séparées par des virgules)", country: "Pays par défaut", region: "Région fiscale / commerciale", eu: "Union européenne", us: "États-Unis / Amérique du Nord", africa: "Afrique UEMOA", uk: "Royaume-Uni", saving: "Sauvegarde...", finish: "Terminer la configuration", saved: "Sauvegardé !", models: { classic: "E-commerce classique", dropshipping: "Dropshipping", pod: "Impression à la demande", digital: "Produits numériques / Services", subscription: "Abonnements", b2b: "B2B / Vente en gros", hybrid: "Hybride / Omnicanal" } },
  en: { loadFailed: "Could not load the configuration", saveFailed: "Could not save", title: "Appearance and branding", intro: "Set up the store's identity: name, logo, colors, typography, languages and URL.", name: "Store name", logo: "Logo URL", color: "Main color", font: "Font", language: "Default language", languages: "Supported languages (comma separated)", preset: "Design preset", modern: "Modern", minimal: "Minimal", corporate: "Corporate", playful: "Playful", siteUrl: "Public site URL", siteExample: "https://your-store.com", model: "Business model", modelHelp: "This choice turns some features on or off (delivery, stock, subscriptions, etc.).", currency: "Default currency", currencies: "Supported currencies (comma separated)", country: "Default country", region: "Tax / sales region", eu: "European Union", us: "United States / North America", africa: "West Africa (UEMOA)", uk: "United Kingdom", saving: "Saving...", finish: "Finish onboarding", saved: "Saved!", models: { classic: "Classic e-commerce", dropshipping: "Dropshipping", pod: "Print on demand", digital: "Digital products / Services", subscription: "Subscriptions", b2b: "B2B / Wholesale", hybrid: "Hybrid / Omnichannel" } },
  de: { loadFailed: "Konfiguration konnte nicht geladen werden", saveFailed: "Fehler beim Speichern", title: "Erscheinungsbild und Marke", intro: "Legen Sie die Identität des Shops fest: Name, Logo, Farben, Schrift, Sprachen und URL.", name: "Name des Shops", logo: "Logo-URL", color: "Hauptfarbe", font: "Schriftart", language: "Standardsprache", languages: "Unterstützte Sprachen (durch Kommas getrennt)", preset: "Designvorlage", modern: "Modern", minimal: "Minimalistisch", corporate: "Business", playful: "Verspielt", siteUrl: "Öffentliche URL der Website", siteExample: "https://ihr-shop.com", model: "Geschäftsmodell", modelHelp: "Diese Wahl aktiviert oder deaktiviert bestimmte Funktionen (Versand, Bestand, Abonnements usw.).", currency: "Standardwährung", currencies: "Unterstützte Währungen (durch Kommas getrennt)", country: "Standardland", region: "Steuer- / Verkaufsregion", eu: "Europäische Union", us: "USA / Nordamerika", africa: "Westafrika (UEMOA)", uk: "Vereinigtes Königreich", saving: "Wird gespeichert...", finish: "Einrichtung abschließen", saved: "Gespeichert!", models: { classic: "Klassischer E-Commerce", dropshipping: "Dropshipping", pod: "Print-on-Demand", digital: "Digitale Produkte / Dienstleistungen", subscription: "Abonnements", b2b: "B2B / Großhandel", hybrid: "Hybrid / Omnichannel" } },
  es: { loadFailed: "No se pudo cargar la configuración", saveFailed: "Error al guardar", title: "Apariencia y marca", intro: "Configure la identidad de la tienda: nombre, logotipo, colores, tipografía, idiomas y URL.", name: "Nombre de la tienda", logo: "URL del logotipo", color: "Color principal", font: "Fuente", language: "Idioma predeterminado", languages: "Idiomas admitidos (separados por comas)", preset: "Estilo de diseño", modern: "Moderno", minimal: "Minimalista", corporate: "Corporativo", playful: "Divertido", siteUrl: "URL pública del sitio", siteExample: "https://su-tienda.com", model: "Modelo de negocio", modelHelp: "Esta elección activa o desactiva algunas funciones (envío, stock, suscripciones, etc.).", currency: "Moneda predeterminada", currencies: "Monedas admitidas (separadas por comas)", country: "País predeterminado", region: "Región fiscal / comercial", eu: "Unión Europea", us: "Estados Unidos / América del Norte", africa: "África Occidental (UEMOA)", uk: "Reino Unido", saving: "Guardando...", finish: "Finalizar la configuración", saved: "¡Guardado!", models: { classic: "Comercio electrónico clásico", dropshipping: "Dropshipping", pod: "Impresión bajo demanda", digital: "Productos digitales / Servicios", subscription: "Suscripciones", b2b: "B2B / Venta al por mayor", hybrid: "Híbrido / Omnicanal" } },
  pt: { loadFailed: "Não foi possível carregar a configuração", saveFailed: "Erro ao salvar", title: "Aparência e marca", intro: "Configure a identidade da loja: nome, logotipo, cores, tipografia, idiomas e URL.", name: "Nome da loja", logo: "URL do logotipo", color: "Cor principal", font: "Fonte", language: "Idioma padrão", languages: "Idiomas compatíveis (separados por vírgulas)", preset: "Estilo de design", modern: "Moderno", minimal: "Minimalista", corporate: "Corporativo", playful: "Divertido", siteUrl: "URL pública do site", siteExample: "https://sua-loja.com", model: "Modelo de negócio", modelHelp: "Esta escolha ativa ou desativa alguns recursos (entrega, estoque, assinaturas etc.).", currency: "Moeda padrão", currencies: "Moedas compatíveis (separadas por vírgulas)", country: "País padrão", region: "Região fiscal / comercial", eu: "União Europeia", us: "Estados Unidos / América do Norte", africa: "África Ocidental (UEMOA)", uk: "Reino Unido", saving: "Salvando...", finish: "Concluir a configuração", saved: "Salvo!", models: { classic: "E-commerce clássico", dropshipping: "Dropshipping", pod: "Impressão sob demanda", digital: "Produtos digitais / Serviços", subscription: "Assinaturas", b2b: "B2B / Atacado", hybrid: "Híbrido / Omnichannel" } },
}

const businessModels = [
  "classic",
  "dropshipping",
  "pod",
  "digital",
  "subscription",
  "b2b",
  "hybrid",
] as const

const defaultConfig = {
  name: "White Shop",
  primaryColor: "#1D4ED8",
  logoUrl: "",
  font: "Inter",
  defaultLanguage: "fr",
  supportedLanguages: "fr,en",
  designPreset: "modern",
  siteUrl: "",
  businessModel: "classic",
  defaultCurrency: "eur",
  currencies: "eur",
  defaultCountry: "FR",
  defaultRegion: "EU",
}

const Onboarding = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [form, setForm] = useState(defaultConfig)
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch("/admin/config")
      .then((res) => {
        if (!res.ok) {
          throw new Error("loadFailed")
        }
        return res.json()
      })
      .then((data) => {
        const config = data.config ?? {}
        setForm({
          name: config.name ?? defaultConfig.name,
          primaryColor: config.primaryColor ?? defaultConfig.primaryColor,
          logoUrl: config.logoUrl ?? defaultConfig.logoUrl,
          font: config.font ?? defaultConfig.font,
          defaultLanguage: config.defaultLanguage ?? defaultConfig.defaultLanguage,
          supportedLanguages:
            Array.isArray(config.supportedLanguages)
              ? config.supportedLanguages.join(",")
              : config.supportedLanguages ?? defaultConfig.supportedLanguages,
          designPreset: config.designPreset ?? defaultConfig.designPreset,
          siteUrl: config.siteUrl ?? defaultConfig.siteUrl,
          businessModel: config.businessModel ?? defaultConfig.businessModel,
          defaultCurrency: config.defaultCurrency ?? defaultConfig.defaultCurrency,
          currencies:
            Array.isArray(config.currencies)
              ? config.currencies.join(",")
              : config.currencies ?? defaultConfig.currencies,
          defaultCountry: config.defaultCountry ?? defaultConfig.defaultCountry,
          defaultRegion: config.defaultRegion ?? defaultConfig.defaultRegion,
        })
      })
      .catch((err) => setError((err as Error).message))
  }, [])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setSaved(false)
    setError(null)

    const payload = {
      name: form.name,
      primaryColor: form.primaryColor,
      logoUrl: form.logoUrl,
      font: form.font,
      defaultLanguage: form.defaultLanguage,
      supportedLanguages: form.supportedLanguages.split(",").map((s) => s.trim()),
      designPreset: form.designPreset,
      siteUrl: form.siteUrl,
      businessModel: form.businessModel,
      defaultCurrency: form.defaultCurrency,
      currencies: form.currencies.split(",").map((s) => s.trim()),
      defaultCountry: form.defaultCountry,
      defaultRegion: form.defaultRegion,
    }

    try {
      const res = await fetch("/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: payload }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? t.saveFailed)
      }
      setSaved(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const countries = new Intl.DisplayNames([lang], { type: "region" })

  return (
    <div style={{ padding: "2rem", maxWidth: "700px" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>
        {t.title}
      </h1>
      <p style={{ marginBottom: "1.5rem", color: "#666" }}>
        {t.intro}
      </p>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
            {t.name}
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            style={inputStyle}
          />
        </div>
        <div>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
            {t.logo}
          </label>
          <input
            name="logoUrl"
            type="url"
            value={form.logoUrl}
            onChange={handleChange}
            style={inputStyle}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.color}
            </label>
            <input
              name="primaryColor"
              type="color"
              value={form.primaryColor}
              onChange={handleChange}
              style={{ ...inputStyle, height: "40px" }}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.font}
            </label>
            <select
              name="font"
              value={form.font}
              onChange={handleChange}
              style={inputStyle}
            >
              <option value="Inter">Inter</option>
              <option value="Poppins">Poppins</option>
              <option value="Roboto">Roboto</option>
              <option value="Playfair Display">Playfair Display</option>
            </select>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.language}
            </label>
            <select
              name="defaultLanguage"
              value={form.defaultLanguage}
              onChange={handleChange}
              style={inputStyle}
            >
              {LANGS.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_NAMES[l]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.languages}
            </label>
            <input
              name="supportedLanguages"
              value={form.supportedLanguages}
              onChange={handleChange}
              style={inputStyle}
            />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.preset}
            </label>
            <select
              name="designPreset"
              value={form.designPreset}
              onChange={handleChange}
              style={inputStyle}
            >
              <option value="modern">{t.modern}</option>
              <option value="minimal">{t.minimal}</option>
              <option value="corporate">{t.corporate}</option>
              <option value="playful">{t.playful}</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.siteUrl}
            </label>
            <input
              name="siteUrl"
              type="url"
              value={form.siteUrl}
              onChange={handleChange}
              placeholder={t.siteExample}
              style={inputStyle}
            />
          </div>
        </div>
        <div>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
            {t.model}
          </label>
          <select
            name="businessModel"
            value={form.businessModel}
            onChange={handleChange}
            style={inputStyle}
          >
            {businessModels.map((value) => (
              <option key={value} value={value}>
                {t.models[value]}
              </option>
            ))}
          </select>
          <p style={{ fontSize: "12px", color: "#666", marginTop: "0.25rem" }}>
            {t.modelHelp}
          </p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.currency}
            </label>
            <select
              name="defaultCurrency"
              value={form.defaultCurrency}
              onChange={handleChange}
              style={inputStyle}
            >
              <option value="eur">EUR</option>
              <option value="usd">USD</option>
              <option value="gbp">GBP</option>
              <option value="xof">XOF</option>
              <option value="cad">CAD</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.currencies}
            </label>
            <input
              name="currencies"
              value={form.currencies}
              onChange={handleChange}
              placeholder="eur,usd,gbp"
              style={inputStyle}
            />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.country}
            </label>
            <select
              name="defaultCountry"
              value={form.defaultCountry}
              onChange={handleChange}
              style={inputStyle}
            >
              <option value="FR">{countries.of("FR")}</option>
              <option value="BE">{countries.of("BE")}</option>
              <option value="CH">{countries.of("CH")}</option>
              <option value="CA">{countries.of("CA")}</option>
              <option value="US">{countries.of("US")}</option>
              <option value="CI">{countries.of("CI")}</option>
              <option value="SN">{countries.of("SN")}</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.region}
            </label>
            <select
              name="defaultRegion"
              value={form.defaultRegion}
              onChange={handleChange}
              style={inputStyle}
            >
              <option value="EU">{t.eu}</option>
              <option value="US">{t.us}</option>
              <option value="AFRICA">{t.africa}</option>
              <option value="UK">{t.uk}</option>
            </select>
          </div>
        </div>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginTop: "1rem" }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "0.5rem 1.5rem",
              background: "#111827",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? t.saving : t.finish}
          </button>
          {saved && <span style={{ color: "#16a34a" }}>{t.saved}</span>}
          {error && <span style={{ color: "#dc2626" }}>{error === "loadFailed" ? t.loadFailed : error}</span>}
        </div>
      </form>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.5rem",
  fontSize: "14px",
  border: "1px solid #e5e7eb",
  borderRadius: "6px",
}

export const config = defineRouteConfig({
  label: "Apparence / Appearance",
  rank: 1,
})

export default Onboarding
