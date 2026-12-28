import { useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useAnalyticsCurrency, useAnalyticsData } from "../../lib/analytics-data"
import { orderStatus, pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { title: "Analytics", export: "Exporter (CSV)", overview: "Vue d'ensemble", live: "En direct", reports: "Rapports", d7: "7 jours", d30: "30 jours", d90: "90 jours", d365: "1 an", loading: "Chargement…", orders: "Commandes", revenue: "Revenus", basket: "Panier moyen", sales: "Ventes {n} derniers jours", liveTitle: "Commandes en direct (actualisation toutes les 15 s)", noOrder: "Aucune commande pour le moment.", order: "Commande", total: "Total", status: "Statut", date: "Date", statuses: "Statuts commandes", noData: "Aucune donnée.", top: "Top produits", noSale: "Aucune vente.", untitled: "Sans titre", currency: "Devise" },
  en: { title: "Analytics", export: "Export (CSV)", overview: "Overview", live: "Live view", reports: "Reports", d7: "7 days", d30: "30 days", d90: "90 days", d365: "1 year", loading: "Loading…", orders: "Orders", revenue: "Revenue", basket: "Average order value", sales: "Sales, last {n} days", liveTitle: "Live orders (refreshes every 15 s)", noOrder: "No orders yet.", order: "Order", total: "Total", status: "Status", date: "Date", statuses: "Order statuses", noData: "No data.", top: "Top products", noSale: "No sales.", untitled: "Untitled", currency: "Currency" },
  de: { title: "Analysen", export: "Exportieren (CSV)", overview: "Übersicht", live: "Live-Ansicht", reports: "Berichte", d7: "7 Tage", d30: "30 Tage", d90: "90 Tage", d365: "1 Jahr", loading: "Wird geladen…", orders: "Bestellungen", revenue: "Umsatz", basket: "Durchschnittlicher Bestellwert", sales: "Verkäufe der letzten {n} Tage", liveTitle: "Live-Bestellungen (Aktualisierung alle 15 s)", noOrder: "Noch keine Bestellungen.", order: "Bestellung", total: "Summe", status: "Status", date: "Datum", statuses: "Bestellstatus", noData: "Keine Daten.", top: "Top-Produkte", noSale: "Keine Verkäufe.", untitled: "Ohne Titel", currency: "Währung" },
  es: { title: "Analíticas", export: "Exportar (CSV)", overview: "Resumen", live: "En vivo", reports: "Informes", d7: "7 días", d30: "30 días", d90: "90 días", d365: "1 año", loading: "Cargando…", orders: "Pedidos", revenue: "Ingresos", basket: "Valor medio del pedido", sales: "Ventas de los últimos {n} días", liveTitle: "Pedidos en vivo (se actualiza cada 15 s)", noOrder: "Aún no hay pedidos.", order: "Pedido", total: "Total", status: "Estado", date: "Fecha", statuses: "Estados de pedidos", noData: "Sin datos.", top: "Productos más vendidos", noSale: "Sin ventas.", untitled: "Sin título", currency: "Moneda" },
  pt: { title: "Análises", export: "Exportar (CSV)", overview: "Visão geral", live: "Ao vivo", reports: "Relatórios", d7: "7 dias", d30: "30 dias", d90: "90 dias", d365: "1 ano", loading: "Carregando…", orders: "Pedidos", revenue: "Receita", basket: "Valor médio do pedido", sales: "Vendas dos últimos {n} dias", liveTitle: "Pedidos ao vivo (atualiza a cada 15 s)", noOrder: "Ainda não há pedidos.", order: "Pedido", total: "Total", status: "Status", date: "Data", statuses: "Status dos pedidos", noData: "Sem dados.", top: "Produtos mais vendidos", noSale: "Sem vendas.", untitled: "Sem título", currency: "Moeda" },
}

const periods = [
  { value: 7, label: "d7" },
  { value: 30, label: "d30" },
  { value: 90, label: "d90" },
  { value: 365, label: "d365" },
]

const cardStyle: React.CSSProperties = {
  padding: "1rem",
  background: "white",
  border: "1px solid #e5e7eb",
  borderRadius: "8px",
  minWidth: "160px",
  flex: "1",
}

function formatPrice(amount: number, lang: string, currency: string) {
  return new Intl.NumberFormat(lang, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount)
}

function downloadCsv(rows: string[][], filename: string) {
  const csv = rows.map((row) => row.map((c) => `"${c}"`).join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const Analytics = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [tab, setTab] = useState<"overview" | "live" | "reports">("overview")
  const [period, setPeriod] = useState(7)
  const { data, loading } = useAnalyticsData(period, tab === "live" ? 15000 : undefined)
  const { currencies, currency, setCurrency } = useAnalyticsCurrency(data)

  const dataOrEmpty = data ?? {
    orders: [] as never[],
    orderCount: 0,
    revenue: 0,
    revenueByCurrency: {},
    orderCountByCurrency: {},
    statusCounts: {},
    topProducts: [],
    dailySales: [] as Array<{ day: string; totals: Record<string, number> }>,
  }

  const maxDay = Math.max(...dataOrEmpty.dailySales.map((d) => d.totals[currency] ?? 0), 1)

  const handleExport = () => {
    if (!data) return
    const rows = [
      [t.order, t.total, t.currency, t.status, t.date],
      ...data.orders.map((o) => [
        o.display_id,
        o.total.toString(),
        (o.currency_code ?? currency).toUpperCase(),
        o.status,
        o.created_at ? new Date(o.created_at).toISOString() : "",
      ]),
    ]
    downloadCsv(rows, `orders-${period}days.csv`)
  }

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: "0.5rem 1rem",
    background: active ? "#111827" : "white",
    color: active ? "white" : "#111827",
    border: "1px solid #e5e7eb",
    borderRadius: "6px",
    cursor: "pointer",
  })

  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h1 style={{ fontSize: "1.5rem" }}>{t.title}</h1>
        <button
          onClick={handleExport}
          style={{
            padding: "0.5rem 1rem",
            background: "#111827",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          {t.export}
        </button>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1.5rem" }}>
        <button style={tabStyle(tab === "overview")} onClick={() => setTab("overview")}>
          {t.overview}
        </button>
        <button style={tabStyle(tab === "live")} onClick={() => setTab("live")}>
          {t.live}
        </button>
        <button style={tabStyle(tab === "reports")} onClick={() => setTab("reports")}>
          {t.reports}
        </button>
        <select
          value={period}
          onChange={(e) => setPeriod(Number(e.target.value))}
          style={{ marginLeft: "auto", padding: "0.5rem", border: "1px solid #e5e7eb", borderRadius: "6px" }}
        >
          {periods.map((p) => (
            <option key={p.value} value={p.value}>
              {t[p.label as "d7" | "d30" | "d90" | "d365"]}
            </option>
          ))}
        </select>
        {currencies.length > 1 && (
          <select
            aria-label={t.currency}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            style={{ padding: "0.5rem", border: "1px solid #e5e7eb", borderRadius: "6px" }}
          >
            {currencies.map((code) => (
              <option key={code} value={code}>{code.toUpperCase()}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <p>{t.loading}</p>
      ) : tab === "overview" ? (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
            <div style={cardStyle}>
              <p style={{ color: "#666", fontSize: "14px" }}>{t.orders}</p>
              <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{dataOrEmpty.orderCount}</p>
            </div>
            <div style={cardStyle}>
              <p style={{ color: "#666", fontSize: "14px" }}>{t.revenue}</p>
              <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{formatPrice(dataOrEmpty.revenueByCurrency[currency] ?? 0, lang, currency)}</p>
            </div>
            <div style={cardStyle}>
              <p style={{ color: "#666", fontSize: "14px" }}>{t.basket}</p>
              <p style={{ fontSize: "2rem", fontWeight: "bold" }}>
                {(dataOrEmpty.orderCountByCurrency[currency] ?? 0) ? formatPrice((dataOrEmpty.revenueByCurrency[currency] ?? 0) / (dataOrEmpty.orderCountByCurrency[currency] ?? 1), lang, currency) : formatPrice(0, lang, currency)}
              </p>
            </div>
          </div>
          <div style={cardStyle}>
            <h2 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>{t.sales.replace("{n}", String(period))}</h2>
            <div style={{ display: "flex", alignItems: "flex-end", gap: "0.5rem", height: "140px" }}>
              {dataOrEmpty.dailySales.map((d) => (
                <div key={d.day} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.25rem" }}>
                  <div
                    style={{
                      width: "100%",
                      background: "#3B82F6",
                      borderRadius: "4px 4px 0 0",
                      height: `${Math.max(((d.totals[currency] ?? 0) / maxDay) * 100, 4)}%`,
                    }}
                  />
                  <span style={{ fontSize: "10px", color: "#666" }}>{d.day.slice(5)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : tab === "live" ? (
        <div style={cardStyle}>
          <h2 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>{t.liveTitle}</h2>
          {dataOrEmpty.orders.length === 0 ? (
            <p>{t.noOrder}</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <th style={{ textAlign: "left", padding: "0.5rem" }}>{t.order}</th>
                  <th style={{ textAlign: "left", padding: "0.5rem" }}>{t.total}</th>
                  <th style={{ textAlign: "left", padding: "0.5rem" }}>{t.status}</th>
                  <th style={{ textAlign: "left", padding: "0.5rem" }}>{t.date}</th>
                </tr>
              </thead>
              <tbody>
                {dataOrEmpty.orders.slice(0, 10).map((order) => (
                  <tr key={order.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                    <td style={{ padding: "0.5rem" }}>#{order.display_id}</td>
                    <td style={{ padding: "0.5rem" }}>{formatPrice(order.total, lang, order.currency_code ?? currency)}</td>
                    <td style={{ padding: "0.5rem" }}>{orderStatus(order.status, lang)}</td>
                    <td style={{ padding: "0.5rem" }}>
                      {order.created_at ? new Date(order.created_at).toLocaleString(lang) : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          <div style={cardStyle}>
            <h2 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>{t.statuses}</h2>
            {Object.keys(dataOrEmpty.statusCounts).length === 0 ? (
              <p>{t.noData}</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {Object.entries(dataOrEmpty.statusCounts).map(([status, count]) => (
                  <li key={status} style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: "1px solid #f3f4f6" }}>
                    <span>{orderStatus(status, lang)}</span>
                    <span style={{ color: "#666" }}>{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div style={cardStyle}>
            <h2 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>{t.top}</h2>
            {dataOrEmpty.topProducts.length === 0 ? (
              <p>{t.noSale}</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {dataOrEmpty.topProducts.map((p) => (
                  <li key={p.title} style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: "1px solid #f3f4f6" }}>
                    <span>{p.title === "Sans titre" ? t.untitled : p.title}</span>
                    <span style={{ color: "#666" }}>{p.quantity}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Analyses / Analytics",
  rank: 7,
})

export default Analytics
