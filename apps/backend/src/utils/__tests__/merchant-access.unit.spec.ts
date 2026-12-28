import { classifyAdminRoute } from "../merchant-access"

const rule = (method: string, url: string) => classifyAdminRoute(method, url).rule

describe("merchant access policy", () => {
  it("denies platform resources, whatever the casing or query", () => {
    for (const url of [
      "/admin/customers",
      "/ADMIN/Customers?limit=1",
      "/admin/users",
      "/admin/api-keys",
      "/admin/invites",
      "/admin/sales-channels",
      "/admin/promotions",
      "/admin/payments",
      "/admin/draft-orders",
      "/admin/clients",
      "/admin/semantic-search/reindex",
    ]) {
      expect(rule("GET", url)).toBe("deny")
      expect(rule("POST", url)).toBe("deny")
    }
  })

  it("never lets a merchant write users or the store", () => {
    expect(rule("GET", "/admin/users/me")).toBe("allow")
    expect(rule("POST", "/admin/users/me")).toBe("allow")
    expect(rule("DELETE", "/admin/users/me")).toBe("deny")
    expect(rule("POST", "/admin/users/user_1")).toBe("deny")
    expect(rule("GET", "/admin/stores")).toBe("allow")
    expect(rule("POST", "/admin/stores/store_1")).toBe("deny")
  })

  it("lets merchants read only their configured shipping options", () => {
    expect(classifyAdminRoute("GET", "/admin/shipping-options/so_1")).toEqual({
      rule: "shipping-options",
      id: "so_1",
    })
    expect(rule("POST", "/admin/shipping-options/so_1")).toBe("deny")
  })

  it("scopes resources and keeps the id", () => {
    expect(classifyAdminRoute("POST", "/admin/products/prod_1")).toEqual({
      rule: "products",
      id: "prod_1",
    })
    expect(classifyAdminRoute("GET", "/admin/orders/")).toEqual({
      rule: "orders",
      id: null,
    })
  })

  it("denies bulk endpoints", () => {
    expect(rule("POST", "/admin/products/batch")).toBe("deny")
    expect(rule("POST", "/admin/products/p/variants/batch")).toBe("deny")
    expect(rule("POST", "/admin/inventory-items/location-levels/batch")).toBe("deny")
  })

  it("answers the dashboard's own requests without opening anything else", () => {
    for (const url of ["/admin/layouts/topbar/configuration", "/admin/modules", "/admin/search-indexes"]) {
      expect(rule("GET", url)).toBe("allow")
      expect(rule("POST", url)).toBe("deny")
    }
    expect(rule("GET", "/admin/cloud/announcements")).toBe("allow")
    expect(rule("GET", "/admin/cloud/auth")).toBe("deny")
    expect(rule("GET", "/admin/notifications?limit=1")).toBe("no-notifications")
    expect(rule("GET", "/admin/notifications/noti_1")).toBe("deny")
  })
})
