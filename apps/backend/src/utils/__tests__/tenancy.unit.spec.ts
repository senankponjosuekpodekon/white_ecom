import { matchesHost, shopUrl } from "../tenancy"
import { templateDesign, templateFor } from "../templates"
import { hasReceived } from "../verified-purchase"

describe("store host", () => {
  const client = { slug: "ayaba", domains: ["maison-ayaba.com"] }
  afterEach(() => delete process.env.SHOPS_BASE_DOMAIN)

  it("matches the subdomain and the store's own domain only", () => {
    process.env.SHOPS_BASE_DOMAIN = "shops.example.com"
    expect(matchesHost(client, "ayaba.shops.example.com")).toBe(true)
    expect(matchesHost(client, "Maison-Ayaba.com:443")).toBe(true)
    expect(matchesHost(client, "ayaba.other.com")).toBe(false)
    expect(shopUrl("ayaba")).toBe("https://ayaba.shops.example.com")
  })
})

describe("templates", () => {
  it("falls back to classic and keeps the merchant's colour", () => {
    expect(templateFor("unknown")).toBe("classic")
    expect(templateDesign("beauty", "#123456").colors.primary).toBe("#123456")
  })
})

describe("verified purchase", () => {
  const order = { items: [{ product_id: "p1" }], fulfillments: [] as object[] }

  it("needs the product to have been sent", () => {
    expect(hasReceived([order], "p1")).toBe(false)
    const sent = { ...order, fulfillments: [{ shipped_at: new Date() }] }
    expect(hasReceived([sent], "p1")).toBe(true)
    expect(hasReceived([sent], "p2")).toBe(false)
  })
})
