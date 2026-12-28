import { escapeHtml, platformEmail } from "../../modules/email/platform-emails"
import { signupContent } from "../store-content"
import { readThemeToken, signThemeToken } from "../theme-token"

describe("signup content", () => {
  it("only reuses the merchant's words", () => {
    const content = signupContent({ name: "Atelier Ayo" }, "fr")
    expect(content.hero).toEqual({ title: "Atelier Ayo" })
    expect(JSON.stringify(content)).not.toMatch(/clients satisfaits|1 000/)
  })

  it("writes legal mentions only with a name and an address", () => {
    const partial = signupContent({ name: "A", legalName: "A SARL" }, "en")
    const full = signupContent(
      { name: "A", legalName: "A SARL", address: "Cotonou" },
      "en"
    )
    expect(JSON.stringify(partial)).not.toContain("Publisher")
    expect(JSON.stringify(full)).toContain("Publisher : A SARL")
  })
})

describe("platform emails", () => {
  it("escapes what the applicant typed", () => {
    expect(escapeHtml('<a href="x">')).toBe("&lt;a href=&quot;x&quot;&gt;")
    const email = platformEmail("request-received", {
      locale: "fr",
      store: "<script>",
    })
    expect(email?.html).not.toContain("<script>")
  })
})

describe("invite token", () => {
  it("is not usable as another kind of token", () => {
    process.env.JWT_SECRET = "test-secret"
    const token = signThemeToken(
      { kind: "invite", owner: "user_1", nonce: "n" },
      60
    )
    expect(readThemeToken(token, "invite")?.owner).toBe("user_1")
    expect(readThemeToken(token, "agent")).toBeNull()
    expect(readThemeToken(`${token}x`, "invite")).toBeNull()
  })
})
