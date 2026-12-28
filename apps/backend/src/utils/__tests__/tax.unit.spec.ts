import { formatTaxRates, parseTaxRates, taxFor } from "../tax"

describe("tax by delivery country", () => {
  it("reads a list of rates", () => {
    expect(parseTaxRates("FR=20, de:19 ; CH=8,1%")).toEqual({ fr: 20, de: 19, ch: 8.1 })
    expect(parseTaxRates("")).toEqual({})
    expect(parseTaxRates("France 20")).toBeNull()
    expect(parseTaxRates("FR=200")).toBeNull()
    expect(formatTaxRates({ fr: 20 })).toBe("FR=20")
  })

  it("uses the country's rate, else the default one", () => {
    const config = { taxRate: 18, taxName: "TVA", taxRates: { fr: 20, us: 0 } }
    expect(taxFor(config, "FR")).toEqual({ rate: 20, name: "TVA" })
    expect(taxFor(config, "bj")?.rate).toBe(18)
    expect(taxFor(config, "us")).toBeUndefined()
    expect(taxFor({}, "fr")).toBeUndefined()
  })
})
