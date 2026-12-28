import { convert, pegRate, priceList, resolveRates } from "../currency"

describe("store currencies", () => {
  it("knows the CFA franc peg and nothing else", () => {
    expect(pegRate("eur", "xof")).toBeCloseTo(655.957)
    expect(pegRate("xof", "xaf")).toBe(1)
    expect(pegRate("eur", "usd")).toBeUndefined()
  })

  it("keeps only currencies that have a rate", () => {
    expect(Object.keys(resolveRates("xof", ["xof", "EUR", "usd"]))).toEqual(["eur"])
    expect(resolveRates("eur", ["usd"], { usd: 1.1 })).toEqual({ usd: 1.1 })
  })

  it("rounds to the currency's own decimals", () => {
    expect(convert(4500, 1 / 655.957, "eur")).toBe(6.86)
    expect(convert(10.01, 655.957, "xof")).toBe(6566)
    expect(priceList(10, "eur", { usd: 1.5 })).toEqual([
      { currency_code: "eur", amount: 10 },
      { currency_code: "usd", amount: 15 },
    ])
  })
})
