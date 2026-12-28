import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import { Lang, pick } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"

type AiAction = "generate" | "description" | "seo" | "translate"

interface QuickPrompt {
  label: string
  type: AiAction
  system: string
  prompt: string
  sourceLocale?: string
  targetLocale?: string
}

const TEXT = {
  fr: {
    failed: "Erreur de génération", title: "Assistant IA", intro: "Générez du contenu pour vos produits, votre SEO et vos traductions.", provider: "Fournisseur :", configured: "configuré", notConfigured: "non configuré", action: "Action", free: "Génération libre", productDescription: "Description produit", productSeo: "SEO produit", translation: "Traduction", source: "Langue source", target: "Langue cible", system: "Consigne système (optionnel)", prompt: "Demande", generate: "Générer", back: "Retour", result: "Résultat", copy: "Copier", slogan: "Slogan accueil",
    descriptionSystem: "Tu es un rédacteur e-commerce. Rédige une description produit courte, vendeuse et SEO-friendly en français.",
    descriptionPrompt: "Titre : .\nCaractéristiques : .\nRédige une description produit de 3 paragraphes.",
    seoSystem: "Tu es un expert SEO e-commerce. Propose un meta title, une meta description et 5 mots-clés en français.",
    seoPrompt: "Produit : .\nDonne un JSON avec metaTitle (max 60 caractères), metaDescription (max 160 caractères) et keywords.",
    translatePrompt: "Texte à traduire : ",
    sloganSystem: "Tu es un copywriter. Génère un slogan court en français pour une boutique en ligne.",
    sloganPrompt: "Boutique : .\nProduits : .\nGénère 3 slogans accrocheurs de moins de 10 mots.",
  },
  en: {
    failed: "Generation error", title: "AI assistant", intro: "Generate content for your products, your SEO and your translations.", provider: "Provider:", configured: "configured", notConfigured: "not configured", action: "Action", free: "Free generation", productDescription: "Product description", productSeo: "Product SEO", translation: "Translation", source: "Source language", target: "Target language", system: "System prompt (optional)", prompt: "Prompt", generate: "Generate", back: "Back", result: "Result", copy: "Copy", slogan: "Home slogan",
    descriptionSystem: "You are an e-commerce copywriter. Write a short, persuasive, SEO-friendly product description in English.",
    descriptionPrompt: "Title: .\nFeatures: .\nWrite a 3-paragraph product description.",
    seoSystem: "You are an e-commerce SEO expert. Suggest a meta title, a meta description and 5 keywords in English.",
    seoPrompt: "Product: .\nReturn JSON with metaTitle (max 60 characters), metaDescription (max 160 characters) and keywords.",
    translatePrompt: "Text to translate: ",
    sloganSystem: "You are a copywriter. Write a short slogan in English for an online store.",
    sloganPrompt: "Store: .\nProducts: .\nWrite 3 catchy slogans of fewer than 10 words.",
  },
  de: {
    failed: "Fehler bei der Erzeugung", title: "KI-Assistent", intro: "Erzeugen Sie Inhalte für Ihre Produkte, Ihr SEO und Ihre Übersetzungen.", provider: "Anbieter:", configured: "konfiguriert", notConfigured: "nicht konfiguriert", action: "Aktion", free: "Freie Erzeugung", productDescription: "Produktbeschreibung", productSeo: "Produkt-SEO", translation: "Übersetzung", source: "Ausgangssprache", target: "Zielsprache", system: "Systemanweisung (optional)", prompt: "Anfrage", generate: "Erzeugen", back: "Zurück", result: "Ergebnis", copy: "Kopieren", slogan: "Startseiten-Slogan",
    descriptionSystem: "Du bist ein E-Commerce-Texter. Schreibe eine kurze, verkaufsstarke und SEO-freundliche Produktbeschreibung auf Deutsch.",
    descriptionPrompt: "Titel: .\nMerkmale: .\nSchreibe eine Produktbeschreibung in 3 Absätzen.",
    seoSystem: "Du bist ein E-Commerce-SEO-Experte. Schlage einen Meta-Titel, eine Meta-Beschreibung und 5 Keywords auf Deutsch vor.",
    seoPrompt: "Produkt: .\nGib ein JSON mit metaTitle (max. 60 Zeichen), metaDescription (max. 160 Zeichen) und keywords zurück.",
    translatePrompt: "Zu übersetzender Text: ",
    sloganSystem: "Du bist ein Werbetexter. Erstelle einen kurzen Slogan auf Deutsch für einen Onlineshop.",
    sloganPrompt: "Shop: .\nProdukte: .\nErstelle 3 eingängige Slogans mit weniger als 10 Wörtern.",
  },
  es: {
    failed: "Error de generación", title: "Asistente de IA", intro: "Genere contenido para sus productos, su SEO y sus traducciones.", provider: "Proveedor:", configured: "configurado", notConfigured: "no configurado", action: "Acción", free: "Generación libre", productDescription: "Descripción de producto", productSeo: "SEO de producto", translation: "Traducción", source: "Idioma de origen", target: "Idioma de destino", system: "Instrucción del sistema (opcional)", prompt: "Petición", generate: "Generar", back: "Volver", result: "Resultado", copy: "Copiar", slogan: "Eslogan de inicio",
    descriptionSystem: "Eres un redactor de comercio electrónico. Escribe en español una descripción de producto corta, comercial y optimizada para SEO.",
    descriptionPrompt: "Título: .\nCaracterísticas: .\nEscribe una descripción de producto de 3 párrafos.",
    seoSystem: "Eres un experto en SEO para comercio electrónico. Propón en español un meta título, una meta descripción y 5 palabras clave.",
    seoPrompt: "Producto: .\nDevuelve un JSON con metaTitle (máx. 60 caracteres), metaDescription (máx. 160 caracteres) y keywords.",
    translatePrompt: "Texto a traducir: ",
    sloganSystem: "Eres un copywriter. Genera en español un eslogan corto para una tienda en línea.",
    sloganPrompt: "Tienda: .\nProductos: .\nGenera 3 eslóganes llamativos de menos de 10 palabras.",
  },
  pt: {
    failed: "Erro na geração", title: "Assistente de IA", intro: "Gere conteúdo para seus produtos, seu SEO e suas traduções.", provider: "Provedor:", configured: "configurado", notConfigured: "não configurado", action: "Ação", free: "Geração livre", productDescription: "Descrição de produto", productSeo: "SEO de produto", translation: "Tradução", source: "Idioma de origem", target: "Idioma de destino", system: "Instrução do sistema (opcional)", prompt: "Pedido", generate: "Gerar", back: "Voltar", result: "Resultado", copy: "Copiar", slogan: "Slogan da página inicial",
    descriptionSystem: "Você é um redator de e-commerce. Escreva em português uma descrição de produto curta, vendedora e otimizada para SEO.",
    descriptionPrompt: "Título: .\nCaracterísticas: .\nEscreva uma descrição de produto em 3 parágrafos.",
    seoSystem: "Você é um especialista em SEO para e-commerce. Proponha em português um meta título, uma meta descrição e 5 palavras-chave.",
    seoPrompt: "Produto: .\nRetorne um JSON com metaTitle (máx. 60 caracteres), metaDescription (máx. 160 caracteres) e keywords.",
    translatePrompt: "Texto a traduzir: ",
    sloganSystem: "Você é um copywriter. Gere em português um slogan curto para uma loja on-line.",
    sloganPrompt: "Loja: .\nProdutos: .\nGere 3 slogans marcantes com menos de 10 palavras.",
  },
}

const quickPrompts = (lang: Lang): QuickPrompt[] => {
  const t = pick(TEXT, lang)
  return [
    { label: t.productDescription, type: "description", system: t.descriptionSystem, prompt: t.descriptionPrompt },
    { label: t.productSeo, type: "seo", system: t.seoSystem, prompt: t.seoPrompt },
    { label: t.translation, type: "translate", system: "", prompt: t.translatePrompt, sourceLocale: lang, targetLocale: lang === "en" ? "fr" : "en" },
    { label: t.slogan, type: "generate", system: t.sloganSystem, prompt: t.sloganPrompt },
  ]
}

const selectClass = "w-full p-2 text-sm border border-gray-200 rounded-md"
const fieldClass = "w-full p-2 text-sm border border-gray-200 rounded-md"

const AiAssistant = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const navigate = useNavigate()
  const [status, setStatus] = useState<{ provider: string; configured: boolean } | null>(null)
  const [type, setType] = useState<AiAction>("generate")
  const [sourceLocale, setSourceLocale] = useState("")
  const [targetLocale, setTargetLocale] = useState("")
  const [prompt, setPrompt] = useState("")
  const [system, setSystem] = useState("")
  const [result, setResult] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch("/admin/ai")
      .then((res) => (res.ok ? res.json() : Promise.reject("Erreur")))
      .then(setStatus)
      .catch(() => setStatus({ provider: "none", configured: false }))
  }, [])

  const handleGenerate = async () => {
    if (!prompt.trim()) return
    setLoading(true)
    setError(null)
    setResult("")
    try {
      const body: Record<string, string> = { type, prompt, system }
      if (sourceLocale) body.sourceLocale = sourceLocale
      if (targetLocale) body.targetLocale = targetLocale

      const res = await fetch("/admin/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? t.failed)
      }
      setResult(data.text)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const applyQuick = (index: number) => {
    const q = quickPrompts(lang)[index]
    setType(q.type)
    setSystem(q.system)
    setPrompt(q.prompt)
    setSourceLocale(q.sourceLocale ?? "")
    setTargetLocale(q.targetLocale ?? "")
    setResult("")
  }

  const copy = () => {
    navigator.clipboard.writeText(result).catch(() => {})
  }

  const statusColor = status?.configured ? "text-emerald-600" : "text-red-600"

  return (
    <Container className="p-6" style={{ maxWidth: "900px" }}>
      <div className="mb-4">
        <Heading level="h1">{t.title}</Heading>
        <Text className="text-ui-fg-subtle mt-1">
          {t.intro}
        </Text>
      </div>

      {status && (
        <div className={`mb-4 ${statusColor}`}>
          <Text>
            {t.provider} {status.provider} —{" "}
            {status.configured ? t.configured : t.notConfigured}
          </Text>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-4">
        {quickPrompts(lang).map((q, i) => (
          <Button key={q.label} variant="secondary" onClick={() => applyQuick(i)}>
            {q.label}
          </Button>
        ))}
      </div>

      <div className="mb-4">
        <label className="font-medium block mb-1">
          {t.action}
        </label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as AiAction)}
          className={selectClass}
        >
          <option value="generate">{t.free}</option>
          <option value="description">{t.productDescription}</option>
          <option value="seo">{t.productSeo}</option>
          <option value="translate">{t.translation}</option>
        </select>
      </div>

      {type === "translate" && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="font-medium block mb-1">
              {t.source}
            </label>
            <input
              value={sourceLocale}
              onChange={(e) => setSourceLocale(e.target.value)}
              placeholder="fr"
              className={fieldClass}
            />
          </div>
          <div>
            <label className="font-medium block mb-1">
              {t.target}
            </label>
            <input
              value={targetLocale}
              onChange={(e) => setTargetLocale(e.target.value)}
              placeholder="en"
              className={fieldClass}
            />
          </div>
        </div>
      )}

      <div className="mb-4">
        <label className="font-medium block mb-1">
          {t.system}
        </label>
        <textarea
          value={system}
          onChange={(e) => setSystem(e.target.value)}
          rows={2}
          className={fieldClass}
        />
      </div>

      <div className="mb-4">
        <label className="font-medium block mb-1">
          {t.prompt}
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={6}
          className={fieldClass}
        />
      </div>

      <div className="flex gap-2 mb-6">
        <Button variant="primary" isLoading={loading} onClick={handleGenerate}>
          {t.generate}
        </Button>
        <Button variant="secondary" onClick={() => navigate("/theme")}>
          {t.back}
        </Button>
      </div>

      {error && <Text className="text-red-600 mb-4">{error}</Text>}

      {result && (
        <Container className="p-4 bg-gray-50">
          <div className="flex justify-between items-center mb-2">
            <Heading level="h3" className="text-base">
              {t.result}
            </Heading>
            <Button variant="secondary" size="small" onClick={copy}>
              {t.copy}
            </Button>
          </div>
          <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
            {result}
          </pre>
        </Container>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Assistant IA / AI assistant",
  rank: 8,
})

export default AiAssistant
