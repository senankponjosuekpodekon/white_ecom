import { returnEmail } from "../../modules/email/return-emails"
import { scopedIdentifier, unscopedIdentifier } from "../buyer-accounts"
import { classifyAdminRoute } from "../merchant-access"

describe("buyer accounts", () => {
  it("names the store in the identifier and can take it out again", () => {
    const scoped = scopedIdentifier("ada@example.com", "client_1")
    expect(scoped).not.toBe("ada@example.com")
    expect(unscopedIdentifier(scoped)).toBe("ada@example.com")
    expect(scopedIdentifier("ada@example.com", "client_2")).not.toBe(scoped)
  })
})

describe("merchant pages", () => {
  it("opens the store's own routes and keeps the native ones closed", () => {
    for (const route of ["shop-orders", "shop-prices", "shop-export", "shop-returns"]) {
      expect(classifyAdminRoute("GET", `/admin/${route}`).rule).not.toBe("deny")
    }
    expect(classifyAdminRoute("POST", "/admin/price-lists").rule).toBe("deny")
  })
})

describe("return emails", () => {
  it("speaks the buyer's language and escapes what was typed", () => {
    const email = returnEmail("return-update", {
      locale: "fr", store: "Lumen", number: 3, status: "approved", note: "<b>x</b>",
    })
    expect(email.subject).toBe("Lumen — Votre retour #3")
    expect(email.html).toContain("&lt;b&gt;x&lt;/b&gt;")
  })
})
