import { useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { exported: "Exporté : {n} produits", badPrice: "Ligne {row}: prix invalide ({name})", untitled: "sans titre", row: "Ligne", importedErrors: "Importé : {n} produit(s) — {e} erreur(s) :", imported: "Importé : {n} produit(s)", title: "Import / Export CSV", formats: "Formats supportés :", columns: "titre,prix,devise,stock", shopify: "ou export Shopify", export: "Exporter les produits (CSV)", importTitle: "Importer des produits", processing: "Traitement...", import: "Importer" },
  en: { exported: "Exported: {n} products", badPrice: "Line {row}: invalid price ({name})", untitled: "untitled", row: "Line", importedErrors: "Imported: {n} product(s) — {e} error(s):", imported: "Imported: {n} product(s)", title: "CSV import / export", formats: "Supported formats:", columns: "title,price,currency,stock", shopify: "or a Shopify export", export: "Export products (CSV)", importTitle: "Import products", processing: "Processing...", import: "Import" },
  de: { exported: "Exportiert: {n} Produkte", badPrice: "Zeile {row}: ungültiger Preis ({name})", untitled: "ohne Titel", row: "Zeile", importedErrors: "Importiert: {n} Produkt(e) — {e} Fehler:", imported: "Importiert: {n} Produkt(e)", title: "CSV-Import / -Export", formats: "Unterstützte Formate:", columns: "Titel,Preis,Währung,Bestand", shopify: "oder Shopify-Export", export: "Produkte exportieren (CSV)", importTitle: "Produkte importieren", processing: "Wird verarbeitet...", import: "Importieren" },
  es: { exported: "Exportado: {n} productos", badPrice: "Línea {row}: precio no válido ({name})", untitled: "sin título", row: "Línea", importedErrors: "Importado: {n} producto(s) — {e} error(es):", imported: "Importado: {n} producto(s)", title: "Importar / exportar CSV", formats: "Formatos admitidos:", columns: "título,precio,moneda,stock", shopify: "o exportación de Shopify", export: "Exportar productos (CSV)", importTitle: "Importar productos", processing: "Procesando...", import: "Importar" },
  pt: { exported: "Exportado: {n} produtos", badPrice: "Linha {row}: preço inválido ({name})", untitled: "sem título", row: "Linha", importedErrors: "Importado: {n} produto(s) — {e} erro(s):", imported: "Importado: {n} produto(s)", title: "Importar / exportar CSV", formats: "Formatos aceitos:", columns: "título,preço,moeda,estoque", shopify: "ou exportação do Shopify", export: "Exportar produtos (CSV)", importTitle: "Importar produtos", processing: "Processando...", import: "Importar" },
}

const toHandle = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ",") {
      row.push(field)
      field = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      row.push(field)
      field = ""
      if (row.some((c) => c.trim() !== "")) rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  row.push(field)
  if (row.some((c) => c.trim() !== "")) rows.push(row)
  return rows
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "")
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
}

function stripEmojis(value: string): string {
  return value
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
}

function parsePrice(value: string): number | null {
  if (!value) return null
  let v = value.trim().replace(/\s/g, "")
  if (v.includes(",") && !v.includes(".")) {
    v = v.replace(",", ".")
  } else if (v.includes(",") && v.includes(".")) {
    v = v.replace(/\./g, "").replace(",", ".")
  }
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : null
}

const CSV = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [csvText, setCsvText] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleExport = async () => {
    setLoading(true)
    setError(null)
    try {
      const products: any[] = []
      const pageSize = 200
      for (let offset = 0; ; offset += pageSize) {
        const res = await fetch(
          `/admin/products?limit=${pageSize}&offset=${offset}`
        )
        const data = await res.json()
        products.push(...(data.products ?? []))
        if (data.count === undefined || products.length >= data.count) break
        if ((data.products ?? []).length === 0) break
      }
      const rows = products.map((p: any) => {
        const variant = p.variants?.[0]
        const price = variant?.prices?.[0]
        return [
          p.title ?? "",
          p.handle ?? "",
          p.description ?? "",
          price ? price.amount.toString() : "",
          price?.currency_code ?? "",
          variant?.inventory_quantity ?? "",
          p.status ?? "",
          p.thumbnail ?? "",
        ]
          .map(escapeCsvCell)
          .join(",")
      })
      const header = "title,handle,description,price,currency,stock,status,thumbnail"
      const csv = [header, ...rows].join("\n")
      const blob = new Blob([csv], { type: "text/csv" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "products.csv"
      a.click()
      URL.revokeObjectURL(url)
      setResult(t.exported.replace("{n}", String(products.length)))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => setCsvText(String(reader.result ?? ""))
    reader.readAsText(file)
  }

  const handleImport = async () => {
    const rows = parseCsv(csvText)
    if (rows.length < 2) return

    const header = rows[0].map((h) => h.trim())
    const isShopify = header.includes("Title") && header.includes("Variant Price")
    const idx = (name: string) => header.indexOf(name)

    setLoading(true)
    setError(null)
    setResult(null)

    let created = 0
    const rowErrors: string[] = []
    let salesChannelId = ""
    try {
      const scRes = await fetch("/admin/sales-channels?limit=1")
      const scData = await scRes.json()
      salesChannelId = scData.sales_channels?.[0]?.id ?? ""
    } catch {
      // sales channel optionnel
    }

    try {
      for (const [rowIndex, line] of rows.slice(1).entries()) {
        const rowNum = rowIndex + 2
        const get = (name: string) => {
          const i = idx(name)
          return i >= 0 ? (line[i] ?? "").trim() : ""
        }

        let title: string
        let priceStr: string
        let currency = "eur"
        let stock = "0"
        let description = ""
        let imageUrl = ""
        let handle = ""
        let status: "published" | "draft" = "published"
        let metaTitle = ""
        let metaDescription = ""
        let sku = ""
        let googleCategory = ""
        let vendor = ""

        if (isShopify) {
          title = get("Title")
          priceStr = get("Variant Price")
          currency = "eur"
          stock = get("Variant Inventory Qty")
          description = stripEmojis(stripHtml(get("Body (HTML)")))
          imageUrl = get("Image Src")
          handle = get("Handle") || toHandle(title)
          status = get("Status").toLowerCase() === "active" ? "published" : "draft"
          metaTitle = get("SEO Title")
          metaDescription = stripEmojis(get("SEO Description"))
          sku = get("Variant SKU")
          googleCategory = get("Product Category")
          vendor = get("Vendor")
        } else {
          ;[title, priceStr, currency, stock] = line.map((s) => s.trim())
          currency = currency || "eur"
          handle = toHandle(title)
        }

        if (!title) continue
        const price = parsePrice(priceStr)
        if (!price || price <= 0) {
          rowErrors.push(
            t.badPrice.replace("{row}", String(rowNum)).replace("{name}", () => title || t.untitled)
          )
          continue
        }
        const priceAmount = Math.round(price * 100) / 100

        const payload = {
          title,
          handle,
          description: description || undefined,
          status,
          thumbnail: imageUrl || undefined,
          images: imageUrl ? [{ url: imageUrl }] : undefined,
          metadata: {
            meta_title: metaTitle,
            meta_description: metaDescription,
            google_product_category: googleCategory,
            brand: vendor,
          },
          options: [{ title: "Default", values: ["Default"] }],
          sales_channels: salesChannelId ? [{ id: salesChannelId }] : undefined,
          variants: [
            {
              title: "Default",
              sku: sku || undefined,
              options: { Default: "Default" },
              prices: [{ currency_code: currency, amount: priceAmount }],
              manage_inventory: true,
              allow_backorder: false,
            },
          ],
        }
        const res = await fetch("/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        if (!res.ok) {
          const body = await res.json().catch(() => null)
          rowErrors.push(
            `${t.row} ${rowNum}: ${title} — ${body?.message ?? `HTTP ${res.status}`}`
          )
          continue
        }
        created++

        const productData = await res.json()
        const productId = productData.product?.id
        const stockQty = parseInt(stock || "0", 10)

        if (productId && stockQty > 0) {
          try {
            const pRes = await fetch(
              `/admin/products/${productId}?fields=variants.inventory_items.inventory_item_id`
            )
            const pData = await pRes.json()
            const invId =
              pData.product?.variants?.[0]?.inventory_items?.[0]?.inventory_item_id
            if (invId) {
              const locRes = await fetch("/admin/stock-locations?limit=1")
              const locData = await locRes.json()
              const locId = locData.stock_locations?.[0]?.id
              if (locId) {
                await fetch(`/admin/inventory-items/${invId}/location-levels`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ location_id: locId, stocked_quantity: stockQty }),
                })
              }
            }
          } catch {
            // stock optionnel
          }
        }
      }
      setResult(
        rowErrors.length
          ? `${t.importedErrors.replace("{n}", String(created)).replace("{e}", String(rowErrors.length))}\n${rowErrors.slice(0, 10).join("\n")}`
          : t.imported.replace("{n}", String(created))
      )
      setCsvText("")
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ padding: "2rem", maxWidth: "800px" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>{t.title}</h1>
      <p style={{ marginBottom: "1.5rem", color: "#666" }}>
        {t.formats} <code>{t.columns}</code> {t.shopify}
        (<code>Title</code>, <code>Variant Price</code>, <code>Image Src</code>…).
      </p>

      <button
        onClick={handleExport}
        disabled={loading}
        style={{
          padding: "0.5rem 1.5rem",
          background: "#111827",
          color: "white",
          border: "none",
          borderRadius: "6px",
          cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.6 : 1,
          marginBottom: "1.5rem",
        }}
      >
        {t.export}
      </button>

      <div>
        <h2 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>{t.importTitle}</h2>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
          }}
          style={{ marginBottom: "0.75rem" }}
        />
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={8}
          placeholder={"T-shirt Premium,19.90,eur,10\nMug Design,12.50,eur,25"}
          style={{
            width: "100%",
            padding: "0.75rem",
            fontSize: "14px",
            fontFamily: "monospace",
            border: "1px solid #e5e7eb",
            borderRadius: "6px",
            marginBottom: "1rem",
          }}
        />
        <button
          onClick={handleImport}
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
          {loading ? t.processing : t.import}
        </button>
      </div>

      <div style={{ marginTop: "1rem" }}>
        {result && <span style={{ color: "#16a34a" }}>{result}</span>}
        {error && <span style={{ color: "#dc2626" }}>{error}</span>}
      </div>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Import / Export CSV",
  nested: "/products",
  rank: 8,
})

export default CSV
