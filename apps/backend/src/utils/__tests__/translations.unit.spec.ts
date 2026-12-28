import { missingLanguages, readTranslation } from "../translations"

describe("product translations", () => {
  it("lists only what is still to write", () => {
    const metadata = { i18n: { en: { title: "Soap", description: "" } } }
    expect(missingLanguages(["fr", "en", "de"], "fr", metadata)).toEqual(["de"])
    expect(missingLanguages(["fr"], "fr", null)).toEqual([])
  })

  it("reads an answer and rejects an unusable one", () => {
    expect(readTranslation('```json\n{"title":"Soap","description":"Mild"}\n```')).toEqual({ title: "Soap", description: "Mild" })
    expect(readTranslation("sorry")).toBeNull()
    expect(readTranslation('{"title":""}')).toBeNull()
  })
})
