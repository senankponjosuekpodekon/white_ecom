// The dashboard lists pages that the API refuses to merchants. Medusa has no
// setting to remove its own menu entries, so they are hidden once the signed-in
// account is known to belong to a store. The API stays the actual guard.
const HIDDEN = ["draft-orders", "orders/export", "products/export", "products/import", "customers", "customer-groups", "promotions", "campaigns", "price-lists", "reservations"]
const SETTINGS = ["store", "users", "regions", "tax-regions", "return-reasons", "refund-reasons", "sales-channels", "product-types", "product-tags", "locations", "publishable-api-keys", "secret-api-keys", "workflows", "translations", "events", "search", "announcements"]

const PATHS = [...HIDDEN, ...SETTINGS.map((name) => `settings/${name}`)].map((name) => `/app/${name}`)

const STYLE_ID = "merchant-menu"

let merchant: boolean | null = null
let asking = false
let askedAt = 0

function apply() {
  const path = window.location.pathname
  // Another account may sign in without a reload.
  if (path.startsWith("/app/login")) {
    merchant = null
    document.getElementById(STYLE_ID)?.remove()
    return
  }
  if (merchant === null) {
    if (asking || Date.now() - askedAt < 2000) return
    asking = true
    askedAt = Date.now()
    fetch("/admin/users/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          merchant = Boolean(data.user.metadata?.client_id)
          apply()
        }
      })
      .catch(() => {})
      .finally(() => {
        asking = false
      })
    return
  }
  if (!merchant) return
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style")
    style.id = STYLE_ID
    style.textContent = `${PATHS.map((p) => `a[href="${p}"]`).join(",")}{display:none!important}`
    document.head.appendChild(style)
  }
  if (PATHS.some((p) => path === p || path.startsWith(`${p}/`))) {
    window.location.replace("/app/orders")
  }
}

if (typeof window !== "undefined") {
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true })
}
