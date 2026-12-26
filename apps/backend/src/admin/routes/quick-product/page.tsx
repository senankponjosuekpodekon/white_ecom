import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { AiGenerateButton } from "../../components/ai-generate-button"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { refused: "Requête refusée", stockFailed: "Produit enregistré, mais le stock n'a pas pu être défini", loadFailed: "Impossible de charger le produit", uploadRefused: "Envoi de l'image refusé", required: "Titre et prix valides requis", updateFailed: "Erreur lors de la mise à jour", createFailed: "Erreur lors de la création du produit", editTitle: "Édition rapide", addTitle: "Ajout rapide de produit", editIntro: "Modifiez les informations principales du produit.", addIntro: "Créez un produit simple en quelques champs. Un handle et une variante par défaut sont générés automatiquement.", template: "Modèle (optionnel)", noTemplate: "— Aucun —", title: "Titre", description: "Description", price: "Prix", genDescription: "Générer une description", stock: "Stock", currency: "Devise", status: "Statut", published: "Publié", draft: "Brouillon", photo: "Photo (fichier ou adresse)", genMeta: "Générer meta title & description", short: "Description courte (optionnel)", summarize: "Résumer", metaTitle: "Meta title (optionnel)", metaDescription: "Meta description (optionnel)", saving: "Sauvegarde...", creating: "Création...", save: "Sauvegarder", create: "Créer le produit", created: "Produit créé !", templates: { tshirt: { title: "T-shirt", description: "T-shirt en coton premium." }, mug: { title: "Mug", description: "Mug céramique 330 ml." }, poster: { title: "Poster", description: "Poster haute qualité, formats variés." }, ebook: { title: "E-book", description: "E-book numérique (PDF)." } } },
  en: { refused: "Request refused", stockFailed: "Product saved, but the stock could not be set", loadFailed: "Could not load the product", uploadRefused: "Image upload refused", required: "A valid title and price are required", updateFailed: "Could not update the product", createFailed: "Could not create the product", editTitle: "Quick edit", addTitle: "Quick add a product", editIntro: "Edit the main details of the product.", addIntro: "Create a simple product in a few fields. A handle and a default variant are generated automatically.", template: "Template (optional)", noTemplate: "— None —", title: "Title", description: "Description", price: "Price", genDescription: "Generate a description", stock: "Stock", currency: "Currency", status: "Status", published: "Published", draft: "Draft", photo: "Photo (file or address)", genMeta: "Generate meta title & description", short: "Short description (optional)", summarize: "Summarize", metaTitle: "Meta title (optional)", metaDescription: "Meta description (optional)", saving: "Saving...", creating: "Creating...", save: "Save", create: "Create product", created: "Product created!", templates: { tshirt: { title: "T-shirt", description: "Premium cotton T-shirt." }, mug: { title: "Mug", description: "330 ml ceramic mug." }, poster: { title: "Poster", description: "High-quality poster, various sizes." }, ebook: { title: "E-book", description: "Digital e-book (PDF)." } } },
  de: { refused: "Anfrage abgelehnt", stockFailed: "Produkt gespeichert, aber der Bestand konnte nicht festgelegt werden", loadFailed: "Produkt konnte nicht geladen werden", uploadRefused: "Bild-Upload abgelehnt", required: "Gültiger Titel und Preis erforderlich", updateFailed: "Fehler beim Aktualisieren", createFailed: "Fehler beim Erstellen des Produkts", editTitle: "Schnellbearbeitung", addTitle: "Produkt schnell hinzufügen", editIntro: "Bearbeiten Sie die wichtigsten Produktangaben.", addIntro: "Erstellen Sie ein einfaches Produkt mit wenigen Feldern. Ein Handle und eine Standardvariante werden automatisch erzeugt.", template: "Vorlage (optional)", noTemplate: "— Keine —", title: "Titel", description: "Beschreibung", price: "Preis", genDescription: "Beschreibung erzeugen", stock: "Bestand", currency: "Währung", status: "Status", published: "Veröffentlicht", draft: "Entwurf", photo: "Foto (Datei oder Adresse)", genMeta: "Meta-Titel & -Beschreibung erzeugen", short: "Kurzbeschreibung (optional)", summarize: "Zusammenfassen", metaTitle: "Meta-Titel (optional)", metaDescription: "Meta-Beschreibung (optional)", saving: "Wird gespeichert...", creating: "Wird erstellt...", save: "Speichern", create: "Produkt erstellen", created: "Produkt erstellt!", templates: { tshirt: { title: "T-Shirt", description: "T-Shirt aus Premium-Baumwolle." }, mug: { title: "Tasse", description: "Keramiktasse, 330 ml." }, poster: { title: "Poster", description: "Hochwertiges Poster, verschiedene Formate." }, ebook: { title: "E-Book", description: "Digitales E-Book (PDF)." } } },
  es: { refused: "Solicitud rechazada", stockFailed: "Producto guardado, pero no se pudo definir el stock", loadFailed: "No se pudo cargar el producto", uploadRefused: "Se rechazó la subida de la imagen", required: "Se requieren un título y un precio válidos", updateFailed: "Error al actualizar", createFailed: "Error al crear el producto", editTitle: "Edición rápida", addTitle: "Añadir producto rápido", editIntro: "Modifique los datos principales del producto.", addIntro: "Cree un producto sencillo en pocos campos. El handle y una variante predeterminada se generan automáticamente.", template: "Plantilla (opcional)", noTemplate: "— Ninguna —", title: "Título", description: "Descripción", price: "Precio", genDescription: "Generar una descripción", stock: "Stock", currency: "Moneda", status: "Estado", published: "Publicado", draft: "Borrador", photo: "Foto (archivo o dirección)", genMeta: "Generar meta título y descripción", short: "Descripción corta (opcional)", summarize: "Resumir", metaTitle: "Meta título (opcional)", metaDescription: "Meta descripción (opcional)", saving: "Guardando...", creating: "Creando...", save: "Guardar", create: "Crear producto", created: "¡Producto creado!", templates: { tshirt: { title: "Camiseta", description: "Camiseta de algodón premium." }, mug: { title: "Taza", description: "Taza de cerámica de 330 ml." }, poster: { title: "Póster", description: "Póster de alta calidad, varios formatos." }, ebook: { title: "E-book", description: "Libro electrónico (PDF)." } } },
  pt: { refused: "Solicitação recusada", stockFailed: "Produto salvo, mas não foi possível definir o estoque", loadFailed: "Não foi possível carregar o produto", uploadRefused: "Envio da imagem recusado", required: "Título e preço válidos são obrigatórios", updateFailed: "Erro ao atualizar", createFailed: "Erro ao criar o produto", editTitle: "Edição rápida", addTitle: "Adicionar produto rápido", editIntro: "Edite as informações principais do produto.", addIntro: "Crie um produto simples em poucos campos. O handle e uma variante padrão são gerados automaticamente.", template: "Modelo (opcional)", noTemplate: "— Nenhum —", title: "Título", description: "Descrição", price: "Preço", genDescription: "Gerar uma descrição", stock: "Estoque", currency: "Moeda", status: "Status", published: "Publicado", draft: "Rascunho", photo: "Foto (arquivo ou endereço)", genMeta: "Gerar meta título e descrição", short: "Descrição curta (opcional)", summarize: "Resumir", metaTitle: "Meta título (opcional)", metaDescription: "Meta descrição (opcional)", saving: "Salvando...", creating: "Criando...", save: "Salvar", create: "Criar produto", created: "Produto criado!", templates: { tshirt: { title: "Camiseta", description: "Camiseta de algodão premium." }, mug: { title: "Caneca", description: "Caneca de cerâmica 330 ml." }, poster: { title: "Pôster", description: "Pôster de alta qualidade, vários formatos." }, ebook: { title: "E-book", description: "E-book digital (PDF)." } } },
}

const toHandle = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

async function api(url: string, body?: unknown) {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message ?? "refused")
  return data
}

// Stock lives on inventory levels, not on the product payload.
async function saveStock(productId: string, quantity: number) {
  const { product } = await api(
    `/admin/products/${productId}?fields=variants.inventory_items.inventory_item_id`
  )
  const itemId = product?.variants?.[0]?.inventory_items?.[0]?.inventory_item_id
  const { stock_locations } = await api("/admin/stock-locations")
  const locationId = stock_locations?.[0]?.id
  if (!itemId || !locationId) {
    throw new Error("stockFailed")
  }
  const base = `/admin/inventory-items/${itemId}/location-levels`
  try {
    await api(`${base}/${locationId}`, { stocked_quantity: quantity })
  } catch {
    await api(base, { location_id: locationId, stocked_quantity: quantity })
  }
}

const QuickProduct = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [currencies, setCurrencies] = useState<string[]>(["eur"])
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    stock: "",
    currency: "eur",
    imageUrl: "",
    status: "published" as "published" | "draft",
    shortDescription: "",
    metaTitle: "",
    metaDescription: "",
  })
  const [productId, setProductId] = useState<string | null>(null)
  const [variantId, setVariantId] = useState<string | null>(null)
  const [template, setTemplate] = useState("")
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  useEffect(() => {
    fetch("/admin/config")
      .then((res) => res.json())
      .then((data) => {
        const config = data.config ?? {}
        // Prices are typed in the main currency; the others follow the rates.
        if (config.defaultCurrency) {
          setCurrencies([config.defaultCurrency.toLowerCase()])
        }
        if (config.defaultCurrency) {
          setForm((prev) => ({ ...prev, currency: config.defaultCurrency }))
        }
      })
      .catch(() => {})

    const id = new URLSearchParams(window.location.search).get("id")
    if (id) {
      setProductId(id)
    }
  }, [])

  useEffect(() => {
    if (!productId) return
    fetch(`/admin/products/${productId}`)
      .then((res) => res.json())
      .then((data) => {
        const product = data.product
        if (!product) return
        const variant = product.variants?.[0]
        const price =
          variant?.prices?.find(
            (p: { currency_code: string }) => p.currency_code === currencies[0]
          ) ?? variant?.prices?.[0]
        setVariantId(variant?.id ?? null)
        const meta = product.metadata ?? {}
        setForm({
          title: product.title ?? "",
          description: product.description ?? "",
          price: price ? price.amount.toString() : "",
          stock: variant?.inventory_quantity?.toString() ?? "",
          currency: price?.currency_code ?? form.currency,
          imageUrl: product.thumbnail ?? "",
          status: product.status ?? "published",
          shortDescription: meta.short_description ?? "",
          metaTitle: meta.meta_title ?? "",
          metaDescription: meta.meta_description ?? "",
        })
      })
      .catch(() => setError("loadFailed"))
  }, [productId, currencies])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const uploadImage = async (file?: File) => {
    if (!file) return
    setError(null)
    const body = new FormData()
    body.append("files", file)
    const res = await fetch("/admin/uploads", { method: "POST", credentials: "include", body })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.files?.[0]?.url) {
      setError(data.message ?? t.uploadRefused)
      return
    }
    setForm((prev) => ({ ...prev, imageUrl: data.files[0].url }))
  }

  const handleTemplate = (value: string) => {
    setTemplate(value)
    const templates: Record<string, { title: string; description: string; price: string }> = {
      tshirt: { ...t.templates.tshirt, price: "19.90" },
      mug: { ...t.templates.mug, price: "12.50" },
      poster: { ...t.templates.poster, price: "15.00" },
      ebook: { ...t.templates.ebook, price: "9.90" },
    }
    const tpl = templates[value]
    if (tpl) {
      setForm((prev) => ({ ...prev, ...tpl }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setSaved(false)
    setError(null)

    const priceAmount = Math.round(parseFloat(form.price) * 100) / 100
    if (!form.title || !priceAmount || priceAmount <= 0) {
      setError(t.required)
      setLoading(false)
      return
    }

    const handle = toHandle(form.title)
    const images = form.imageUrl ? [{ url: form.imageUrl }] : undefined
    const thumbnail = form.imageUrl || undefined

    const basePayload = {
      title: form.title,
      handle,
      description: form.description,
      status: form.status,
      thumbnail,
      images,
      metadata: {
        short_description: form.shortDescription,
        meta_title: form.metaTitle,
        meta_description: form.metaDescription,
      },
    }

    const payload = productId
      ? {
          ...basePayload,
          variants: variantId
            ? [
                {
                  id: variantId,
                  title: "Default",
                  manage_inventory: form.stock !== "",
                  prices: [
                    {
                      currency_code: form.currency,
                      amount: priceAmount,
                    },
                  ],
                },
              ]
            : undefined,
        }
      : {
          ...basePayload,
          options: [{ title: "Default", values: ["Default"] }],
          variants: [
            {
              title: "Default",
              options: { Default: "Default" },
              prices: [
                {
                  currency_code: form.currency,
                  amount: priceAmount,
                },
              ],
              manage_inventory: form.stock !== "",
              allow_backorder: false,
            },
          ],
        }

    try {
      const url = productId ? `/admin/products/${productId}` : "/admin/products"
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message ?? (productId ? t.updateFailed : t.createFailed))
      }
      if (form.stock !== "") {
        await saveStock(data.product.id, parseInt(form.stock, 10))
      }
      setSaved(true)
      if (!productId) {
        setForm({
          title: "",
          description: "",
          price: "",
          stock: "",
          currency: currencies[0],
          imageUrl: "",
          status: "published",
          shortDescription: "",
          metaTitle: "",
          metaDescription: "",
        })
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ padding: "2rem", maxWidth: "700px" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>
        {productId ? t.editTitle : t.addTitle}
      </h1>
      <p style={{ marginBottom: "1.5rem", color: "#666" }}>
        {productId ? t.editIntro : t.addIntro}
      </p>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
            {t.template}
          </label>
          <select
            value={template}
            onChange={(e) => handleTemplate(e.target.value)}
            style={inputStyle}
          >
            <option value="">{t.noTemplate}</option>
            <option value="tshirt">{t.templates.tshirt.title}</option>
            <option value="mug">{t.templates.mug.title}</option>
            <option value="poster">{t.templates.poster.title}</option>
            <option value="ebook">{t.templates.ebook.title}</option>
          </select>
        </div>
        <div>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
            {t.title}
          </label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            style={inputStyle}
          />
        </div>
        <div>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
            {t.description}
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={4}
            style={inputStyle}
          />
          <div style={{ marginTop: "0.5rem" }}>
            <AiGenerateButton
              type="description"
              prompt={form.title}
              context={`Prix: ${form.price} ${form.currency.toUpperCase()}`}
              label={t.genDescription}
              onResult={(text) => setForm((prev) => ({ ...prev, description: text }))}
              onError={setAiError}
            />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.price} ({form.currency.toUpperCase()})
            </label>
            <input
              name="price"
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={handleChange}
              required
              style={inputStyle}
            />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.stock}
            </label>
            <input
              name="stock"
              type="number"
              min="0"
              value={form.stock}
              onChange={handleChange}
              style={inputStyle}
            />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.currency}
            </label>
            <select
              name="currency"
              value={form.currency}
              onChange={handleChange}
              style={inputStyle}
            >
              {currencies.map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
              {t.status}
            </label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              style={inputStyle}
            >
              <option value="published">{t.published}</option>
              <option value="draft">{t.draft}</option>
            </select>
          </div>
        </div>
        <div>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
            {t.photo}
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => uploadImage(e.target.files?.[0])}
            style={{ ...inputStyle, marginBottom: "0.5rem" }}
          />
          <input
            name="imageUrl"
            type="url"
            value={form.imageUrl}
            onChange={handleChange}
            placeholder="https://example.com/image.jpg"
            style={inputStyle}
          />
        </div>
        <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: "1rem" }}>
          <h2 style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>SEO</h2>
          <div style={{ marginBottom: "0.75rem" }}>
            <AiGenerateButton
              type="seo"
              prompt={form.title}
              context={form.description}
              label={t.genMeta}
              onResult={(text) => {
                const [title = "", ...rest] = text.split("\n")
                const desc = rest.join(" ").trim()
                setForm((prev) => ({
                  ...prev,
                  metaTitle: title.trim().slice(0, 60),
                  metaDescription: desc.slice(0, 160),
                }))
              }}
              onError={setAiError}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div>
              <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
                {t.short}
              </label>
              <input
                name="shortDescription"
                value={form.shortDescription}
                onChange={handleChange}
                style={inputStyle}
              />
              <div style={{ marginTop: "0.5rem" }}>
                <AiGenerateButton
                  type="description"
                  prompt={form.title}
                  system="You are an e-commerce copywriter. Write a very short product hook (1 sentence, max 150 characters). Return only the hook, no commentary."
                  label={t.summarize}
                  onResult={(text) => setForm((prev) => ({ ...prev, shortDescription: text }))}
                  onError={setAiError}
                />
              </div>
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
                {t.metaTitle}
              </label>
              <input
                name="metaTitle"
                value={form.metaTitle}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}>
                {t.metaDescription}
              </label>
              <textarea
                name="metaDescription"
                value={form.metaDescription}
                onChange={handleChange}
                rows={3}
                style={inputStyle}
              />
            </div>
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
            {loading
              ? productId ? t.saving : t.creating
              : productId ? t.save : t.create}
          </button>
          {saved && <span style={{ color: "#16a34a" }}>{t.created}</span>}
          {error && <span style={{ color: "#dc2626" }}>
            {error === "refused" || error === "stockFailed" || error === "loadFailed" ? t[error] : error}
          </span>}
          {aiError && <span style={{ color: "#dc2626" }}>{aiError}</span>}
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
  label: "Ajout rapide / Quick add",
  nested: "/products",
  rank: 2,
})

export default QuickProduct
