// Access policy for admin users bound to a tenant ("merchants"). Deny by
// default: a route a merchant may use has to be listed here.

export type MerchantRule =
  | "allow"
  | "deny"
  | "no-notifications"
  | "products"
  | "orders"
  | "inventory"
  | "stock"
  | "reviews"
  | "shipping-options"

export type AdminRoute = { rule: MerchantRule; id: string | null }

const READ_ONLY = new Set([
  "stores",
  "regions",
  "currencies",
  "collections",
  "product-categories",
  "product-types",
  "product-tags",
  "shipping-profiles",
  "price-preferences",
  "tax-regions",
  "feature-flags",
  "plugins",
  "views",
  "payment-config",
  // Asked for by the dashboard itself on every page: own screen layout and
  // the names of the installed modules and search indexes. Refused, the
  // settings pages keep asking again without end.
  "layouts",
  "modules",
  "search-indexes",
])

// Tenant-scoped by their own route handlers.
const OWN_SCOPED = new Set(["shop-orders", "shop-prices", "shop-export", "shop-returns", "config", "content", "theme", "delivery", "ai", "analytics", "translations", "shop-payments", "shop-promos", "shop-customers", "shop-billing"])

const DENY: AdminRoute = { rule: "deny", id: null }

/** `url` is req.originalUrl: req.path is relative to the middleware mount. */
export function classifyAdminRoute(method: string, url: string): AdminRoute {
  const parts = url.split("?")[0].split("/").filter(Boolean)
  if (parts[0]?.toLowerCase() !== "admin") {
    return DENY
  }
  const resource = (parts[1] ?? "").toLowerCase()
  const id = parts[2] ?? null
  const sub = parts.slice(3).map((p) => p.toLowerCase())
  const read = method === "GET" || method === "HEAD" || method === "OPTIONS"

  if (resource === "users") {
    return (read || method === "POST") && id?.toLowerCase() === "me" && !sub.length
      ? { rule: "allow", id: null }
      : DENY
  }
  if (READ_ONLY.has(resource)) {
    return read ? { rule: "allow", id: null } : DENY
  }
  if (OWN_SCOPED.has(resource)) {
    return { rule: "allow", id: null }
  }
  if (resource === "cloud") {
    return read && id?.toLowerCase() === "announcements" && !sub.length
      ? { rule: "allow", id: null }
      : DENY
  }
  // The feed is shared by the whole platform: a merchant gets an empty one.
  if (resource === "notifications") {
    return read && !id ? { rule: "no-notifications", id: null } : DENY
  }
  if (resource === "uploads") {
    return method === "POST" ? { rule: "allow", id: null } : DENY
  }
  if (resource === "stock-locations") {
    return read ? { rule: "stock", id } : DENY
  }
  if (resource === "shipping-options") {
    return read ? { rule: "shipping-options", id } : DENY
  }
  if (resource === "reviews") {
    return { rule: "reviews", id }
  }
  if (resource === "products") {
    // Bulk endpoints accept arbitrary ids in their body.
    if (
      ["import", "imports", "export", "batch"].includes(id?.toLowerCase() ?? "") ||
      sub.includes("batch")
    ) {
      return DENY
    }
    return { rule: "products", id }
  }
  if (resource === "orders") {
    return id?.toLowerCase() === "export" ? DENY : { rule: "orders", id }
  }
  if (resource === "inventory-items") {
    if (
      ["batch", "location-levels"].includes(id?.toLowerCase() ?? "") ||
      sub.includes("batch")
    ) {
      return DENY
    }
    return { rule: "inventory", id }
  }
  return DENY
}
