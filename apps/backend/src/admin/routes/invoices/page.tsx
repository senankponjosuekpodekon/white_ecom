import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button, Input } from "@medusajs/ui"
import { Lang, pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { title: "Factures", intro: "Générez une facture imprimable (ou enregistrable en PDF via le dialogue d'impression) pour chaque commande.", store: "Boutique", search: "Rechercher (n° ou email)", loadFailed: "Impossible de charger les commandes", invoiceFailed: "Impossible de générer la facture", loading: "Chargement…", none: "Aucune commande.", invoice: "Facture", billedTo: "Facturé à", shippedTo: "Livré à", product: "Produit", variant: "Variante", qty: "Qté", unit: "P.U.", total: "Total", subtotal: "Sous-total", delivery: "Livraison", discount: "Réduction", tax: "TVA" },
  en: { title: "Invoices", intro: "Generate a printable invoice (or save it as PDF from the print dialog) for each order.", store: "Store", search: "Search (number or email)", loadFailed: "Could not load orders", invoiceFailed: "Could not generate the invoice", loading: "Loading…", none: "No orders.", invoice: "Invoice", billedTo: "Billed to", shippedTo: "Shipped to", product: "Product", variant: "Variant", qty: "Qty", unit: "Unit price", total: "Total", subtotal: "Subtotal", delivery: "Delivery", discount: "Discount", tax: "Tax" },
  de: { title: "Rechnungen", intro: "Erstellen Sie für jede Bestellung eine druckbare Rechnung (oder speichern Sie sie im Druckdialog als PDF).", store: "Shop", search: "Suchen (Nr. oder E-Mail)", loadFailed: "Bestellungen konnten nicht geladen werden", invoiceFailed: "Rechnung konnte nicht erstellt werden", loading: "Wird geladen…", none: "Keine Bestellungen.", invoice: "Rechnung", billedTo: "Rechnungsadresse", shippedTo: "Lieferadresse", product: "Produkt", variant: "Variante", qty: "Menge", unit: "Einzelpreis", total: "Gesamt", subtotal: "Zwischensumme", delivery: "Versand", discount: "Rabatt", tax: "MwSt." },
  es: { title: "Facturas", intro: "Genere una factura imprimible (o guárdela en PDF desde el diálogo de impresión) para cada pedido.", store: "Tienda", search: "Buscar (n.º o email)", loadFailed: "No se pudieron cargar los pedidos", invoiceFailed: "No se pudo generar la factura", loading: "Cargando…", none: "No hay pedidos.", invoice: "Factura", billedTo: "Facturado a", shippedTo: "Enviado a", product: "Producto", variant: "Variante", qty: "Cant.", unit: "Precio unit.", total: "Total", subtotal: "Subtotal", delivery: "Envío", discount: "Descuento", tax: "IVA" },
  pt: { title: "Faturas", intro: "Gere uma fatura para imprimir (ou salvar em PDF pela janela de impressão) para cada pedido.", store: "Loja", search: "Buscar (nº ou e-mail)", loadFailed: "Não foi possível carregar os pedidos", invoiceFailed: "Não foi possível gerar a fatura", loading: "Carregando…", none: "Nenhum pedido.", invoice: "Fatura", billedTo: "Cobrança para", shippedTo: "Entregue a", product: "Produto", variant: "Variante", qty: "Qtd.", unit: "Preço unit.", total: "Total", subtotal: "Subtotal", delivery: "Entrega", discount: "Desconto", tax: "Imposto" },
}

type OrderSummary = {
  id: string
  display_id: string | number
  total: number
  currency_code: string
  status: string
  created_at: string
  email?: string
}

const fmt = (amount: number, currency: string, lang: string) =>
  new Intl.NumberFormat(lang, {
    style: "currency",
    currency: (currency ?? "eur").toUpperCase(),
  }).format(amount)

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")

const buildInvoiceHtml = (order: any, storeName: string, lang: Lang) => {
  const t = pick(TEXT, lang)
  const shipping = order.shipping_address ?? {}
  const billing = order.billing_address ?? shipping
  const addressBlock = (a: any) =>
    [
      `${a.first_name ?? ""} ${a.last_name ?? ""}`.trim(),
      a.address_1,
      `${a.postal_code ?? ""} ${a.city ?? ""}`.trim(),
      (a.country_code ?? "").toUpperCase(),
    ]
      .filter(Boolean)
      .map(escapeHtml)
      .join("<br/>")

  const rows = (order.items ?? [])
    .map(
      (item: any) => `<tr>
        <td>${escapeHtml(item.title)}</td>
        <td>${escapeHtml(item.variant_title ?? item.variant?.title ?? "")}</td>
        <td style="text-align:right">${item.quantity}</td>
        <td style="text-align:right">${fmt(item.unit_price ?? 0, order.currency_code, lang)}</td>
        <td style="text-align:right">${fmt((item.unit_price ?? 0) * (item.quantity ?? 0), order.currency_code, lang)}</td>
      </tr>`
    )
    .join("")

  return `<!doctype html><html><head><meta charset="utf-8"><title>${t.invoice} ${order.display_id}</title>
<style>
  body { font-family: system-ui, sans-serif; color: #111; max-width: 720px; margin: 40px auto; padding: 0 16px; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .muted { color: #666; font-size: 13px; }
  .cols { display: flex; justify-content: space-between; margin: 24px 0; gap: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  th { text-align: left; border-bottom: 2px solid #111; padding: 6px 4px; }
  td { border-bottom: 1px solid #e5e7eb; padding: 6px 4px; }
  .totals { margin-left: auto; width: 260px; font-size: 13px; }
  .totals div { display: flex; justify-content: space-between; padding: 3px 0; }
  .totals .grand { font-weight: 700; font-size: 15px; border-top: 2px solid #111; margin-top: 6px; padding-top: 6px; }
</style></head><body>
  <h1>${escapeHtml(storeName)}</h1>
  <p class="muted">${t.invoice} #${escapeHtml(order.display_id)} — ${new Date(order.created_at).toLocaleDateString(lang)}</p>
  <div class="cols">
    <div><strong>${t.billedTo}</strong><br/>${addressBlock(billing) || escapeHtml(order.email ?? "")}</div>
    <div><strong>${t.shippedTo}</strong><br/>${addressBlock(shipping) || "—"}</div>
  </div>
  <table><thead><tr><th>${t.product}</th><th>${t.variant}</th><th style="text-align:right">${t.qty}</th><th style="text-align:right">${t.unit}</th><th style="text-align:right">${t.total}</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="totals">
    <div><span>${t.subtotal}</span><span>${fmt(order.item_total ?? order.subtotal ?? order.total, order.currency_code, lang)}</span></div>
    <div><span>${t.delivery}</span><span>${fmt(order.shipping_total ?? 0, order.currency_code, lang)}</span></div>
    ${(order.discount_total ?? 0) > 0 ? `<div><span>${t.discount}</span><span>-${fmt(order.discount_total, order.currency_code, lang)}</span></div>` : ""}
    <div><span>${t.tax}</span><span>${fmt(order.tax_total ?? 0, order.currency_code, lang)}</span></div>
    <div class="grand"><span>${t.total}</span><span>${fmt(order.total ?? 0, order.currency_code, lang)}</span></div>
  </div>
</body></html>`
}

const Invoices = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [storeName, setStoreName] = useState("")
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch("/admin/orders?limit=100&order=-created_at&fields=id,display_id,total,currency_code,status,created_at,email").then((r) => r.json()),
      fetch("/admin/config").then((r) => r.json()).catch(() => ({})),
    ])
      .then(([ordersData, configData]) => {
        setOrders(ordersData.orders ?? [])
        if (configData?.config?.name) setStoreName(configData.config.name)
      })
      .catch(() => setError("loadFailed"))
      .finally(() => setLoading(false))
  }, [])

  const openInvoice = async (orderId: string) => {
    setError(null)
    try {
      const res = await fetch(`/admin/orders/${orderId}`)
      const { order } = await res.json()
      if (!order) throw new Error("not found")
      const win = window.open("", "_blank", "width=800,height=1000")
      if (!win) throw new Error("popup blocked")
      win.document.write(buildInvoiceHtml(order, storeName || t.store, lang))
      win.document.close()
      win.focus()
      win.print()
    } catch {
      setError("invoiceFailed")
    }
  }

  const filtered = orders.filter(
    (o) =>
      !search ||
      String(o.display_id).includes(search) ||
      (o.email ?? "").toLowerCase().includes(search.toLowerCase())
  )

  return (
    <Container className="p-6" style={{ maxWidth: "800px" }}>
      <Heading level="h1">{t.title}</Heading>
      <Text className="text-ui-fg-subtle mt-2">
        {t.intro}
      </Text>

      <div className="mt-4" style={{ maxWidth: "320px" }}>
        <Input
          placeholder={t.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && (
        <Text className="text-ui-fg-error mt-4">
          {t[error as "loadFailed" | "invoiceFailed"]}
        </Text>
      )}
      {loading && <Text className="text-ui-fg-subtle mt-4">{t.loading}</Text>}

      {!loading && filtered.length === 0 && (
        <Text className="text-ui-fg-subtle mt-6">{t.none}</Text>
      )}

      <div className="mt-4 space-y-2">
        {filtered.map((order) => (
          <div
            key={order.id}
            className="flex items-center justify-between border border-ui-border-base rounded-lg p-3"
          >
            <div>
              <span className="font-medium">#{order.display_id}</span>
              <span className="text-ui-fg-subtle ml-3 text-sm">
                {order.email ?? "—"} · {new Date(order.created_at).toLocaleDateString(lang)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm">
                {fmt(order.total, order.currency_code, lang)}
              </span>
              <Button variant="secondary" onClick={() => openInvoice(order.id)}>
                {t.invoice}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Factures / Invoices",
  nested: "/orders",
  rank: 3,
})

export default Invoices
