import { sectionsSchema } from "../theme-schema"
import { readThemeToken, signThemeToken } from "../theme-token"
import { mergeContent } from "../default-content"

describe("theme schema", () => {
  const section = { id: "hero", type: "slider", settings: {} }
  const ok = (sections: unknown) => sectionsSchema.safeParse(sections).success

  it("accepts a known section and refuses unknown or duplicate ones", () => {
    expect(ok([section])).toBe(true)
    expect(ok([{ ...section, type: "iframe" }])).toBe(false)
    expect(ok([section, section])).toBe(false)
  })

  it("refuses unsafe links", () => {
    for (const link of ["javascript:alert(1)", "//evil.example", "http://x.example"]) {
      expect(ok([{ ...section, settings: { button_link: link } }])).toBe(false)
    }
    expect(ok([{ ...section, settings: { button_link: "/products" } }])).toBe(true)
  })
})

describe("theme tokens", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "test"
  })

  it("rejects tampering, wrong kind and expiry", () => {
    const token = signThemeToken({ kind: "agent", owner: "a" }, 60)
    expect(readThemeToken(token, "agent")?.owner).toBe("a")
    expect(readThemeToken(token, "preview")).toBeNull()
    expect(readThemeToken(`x${token}`, "agent")).toBeNull()
    expect(readThemeToken(signThemeToken({ kind: "agent", owner: "a" }, -1), "agent")).toBeNull()
  })
})

describe("mergeContent", () => {
  it("keeps locales other than fr and en", () => {
    const merged = mergeContent({ fr: {} }, { de: { hero: { title: "Hallo" } } } as never)
    expect((merged as any).de.hero.title).toBe("Hallo")
  })
})
