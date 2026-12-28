import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useAnalyticsCurrency, useAnalyticsData } from "../../lib/analytics-data"
import { orderStatus, pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { title: "Tableau de bord", loading: "Chargement…", products: "Produits", customers: "Clients (7 j)", orders: "Commandes (7 j)", revenue: "Revenus (7 j)", sales: "Ventes 7 derniers jours", top: "Top produits", noSale: "Aucune vente.", statuses: "Statuts commandes", latest: "Dernières commandes", noOrder: "Aucune commande pour le moment.", order: "Commande", total: "Total", status: "Statut", date: "Date", untitled: "Sans titre", currency: "Devise" },
  en: { title: "Dashboard", loading: "Loading…", products: "Products", customers: "Customers (7 d)", orders: "Orders (7 d)", revenue: "Revenue (7 d)", sales: "Sales, last 7 days", top: "Top products", noSale: "No sales.", statuses: "Order statuses", latest: "Latest orders", noOrder: "No orders yet.", order: "Order", total: "Total", status: "Status", date: "Date", untitled: "Untitled", currency: "Currency" },
  de: { title: "Übersicht", loading: "Wird geladen…", products: "Produkte", customers: "Kunden (7 T.)", orders: "Bestellungen (7 T.)", revenue: "Umsatz (7 T.)", sales: "Verkäufe der letzten 7 Tage", top: "Top-Produkte", noSale: "Keine Verkäufe.", statuses: "Bestellstatus", latest: "Letzte Bestellungen", noOrder: "Noch keine Bestellungen.", order: "Bestellung", total: "Summe", status: "Status", date: "Datum", untitled: "Ohne Titel", currency: "Währung" },
  es: { title: "Panel", loading: "Cargando…", products: "Productos", customers: "Clientes (7 d)", orders: "Pedidos (7 d)", revenue: "Ingresos (7 d)", sales: "Ventas de los últimos 7 días", top: "Productos más vendidos", noSale: "Sin ventas.", statuses: "Estados de pedidos", latest: "Últimos pedidos", noOrder: "Aún no hay pedidos.", order: "Pedido", total: "Total", status: "Estado", date: "Fecha", untitled: "Sin título", currency: "Moneda" },
  pt: { title: "Painel", loading: "Carregando…", products: "Produtos", customers: "Clientes (7 d)", orders: "Pedidos (7 d)", revenue: "Receita (7 d)", sales: "Vendas dos últimos 7 dias", top: "Produtos mais vendidos", noSale: "Sem vendas.", statuses: "Status dos pedidos", latest: "Últimos pedidos", noOrder: "Ainda não há pedidos.", order: "Pedido", total: "Total", status: "Status", date: "Data", untitled: "Sem título", currency: "Moeda" },
}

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

const Dashboard = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [productCount, setProductCount] = useState(0)
  const { data, loading } = useAnalyticsData(7)
  const { currencies, currency, setCurrency } = useAnalyticsCurrency(data)

  useEffect(() => {
    // Product count is tenant-scoped by the middleware; customer count comes
    // from the scoped analytics endpoint (unique buyers on the range).
    fetch("/admin/products?limit=1")
      .then((res) => res.json())
      .then((products) => setProductCount(products.count ?? 0))
      .catch(() => {})
  }, [])

  const dataOrEmpty = data ?? {
    orders: [] as never[],
    orderCount: 0,
    revenue: 0,
    revenueByCurrency: {},
    orderCountByCurrency: {},
    uniqueCustomers: 0,
    statusCounts: {},
    topProducts: [],
    dailySales: [] as Array<{ day: string; totals: Record<string, number> }>,
  }

  const maxDay = Math.max(...dataOrEmpty.dailySales.map((d) => d.totals[currency] ?? 0), 1)

  return (
    <div style={{ padding: "2rem" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "1.5rem" }}>{t.title}</h1>
      {loading ? (
        <p>{t.loading}</p>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
            <div style={cardStyle}>
              <p style={{ color: "#666", fontSize: "14px" }}>{t.products}</p>
              <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{productCount}</p>
            </div>
            <div style={cardStyle}>
              <p style={{ color: "#666", fontSize: "14px" }}>{t.customers}</p>
              <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{dataOrEmpty.uniqueCustomers ?? 0}</p>
            </div>
            <div style={cardStyle}>
              <p style={{ color: "#666", fontSize: "14px" }}>{t.orders}</p>
              <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{dataOrEmpty.orderCount}</p>
            </div>
            <div style={cardStyle}>
              <p style={{ color: "#666", fontSize: "14px" }}>{t.revenue}</p>
              <p style={{ fontSize: "2rem", fontWeight: "bold" }}>{formatPrice(dataOrEmpty.revenueByCurrency[currency] ?? 0, lang, currency)}</p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "2rem" }}>
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ fontSize: "1.1rem", margin: 0 }}>{t.sales}</h2>
                {currencies.length > 1 && (
                  <label style={{ fontSize: "12px", color: "#666" }}>
                    {t.currency}{" "}
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                      {currencies.map((code) => (
                        <option key={code} value={code}>{code.toUpperCase()}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: "0.5rem", height: "120px" }}>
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

            <div style={cardStyle}>
              <h2 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>{t.top}</h2>
              {dataOrEmpty.topProducts.length === 0 ? (
                <p>{t.noSale}</p>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {dataOrEmpty.topProducts.slice(0, 3).map((p) => (
                    <li key={p.title} style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: "1px solid #f3f4f6" }}>
                      <span>{p.title === "Sans titre" ? t.untitled : p.title}</span>
                      <span style={{ color: "#666" }}>{p.quantity}</span>
                    </li>
                  ))}
                </ul>
              )}
              <h2 style={{ fontSize: "1.1rem", margin: "1rem 0 0.5rem" }}>{t.statuses}</h2>
              {Object.entries(dataOrEmpty.statusCounts).map(([status, count]) => (
                <div key={status} style={{ display: "flex", justifyContent: "space-between", padding: "0.25rem 0" }}>
                  <span>{orderStatus(status, lang)}</span>
                  <span style={{ color: "#666" }}>{count}</span>
                </div>
              ))}
            </div>
          </div>

          <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>{t.latest}</h2>
          {dataOrEmpty.orders.length === 0 ? (
            <p>{t.noOrder}</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", background: "white", border: "1px solid #e5e7eb", borderRadius: "8px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <th style={{ textAlign: "left", padding: "0.75rem" }}>{t.order}</th>
                  <th style={{ textAlign: "left", padding: "0.75rem" }}>{t.total}</th>
                  <th style={{ textAlign: "left", padding: "0.75rem" }}>{t.status}</th>
                  <th style={{ textAlign: "left", padding: "0.75rem" }}>{t.date}</th>
                </tr>
              </thead>
              <tbody>
                {dataOrEmpty.orders.slice(0, 5).map((order) => (
                  <tr key={order.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                    <td style={{ padding: "0.75rem" }}>#{order.display_id}</td>
                    <td style={{ padding: "0.75rem" }}>{formatPrice(order.total, lang, order.currency_code ?? currency)}</td>
                    <td style={{ padding: "0.75rem" }}>{orderStatus(order.status, lang)}</td>
                    <td style={{ padding: "0.75rem" }}>
                      {order.created_at ? new Date(order.created_at).toLocaleDateString(lang) : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Tableau de bord / Dashboard",
  rank: 1,
})

export default Dashboard
