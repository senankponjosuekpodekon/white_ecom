// A store prices in its main currency; other currencies are derived from it with
// the merchant's rate (units of that currency for 1 unit of the main one).
export type Rates = Record<string, number>

const EUR_PEGS: Rates = { xof: 655.957, xaf: 655.957 }

/** Rates the platform may assume: the CFA francs are pegged to the euro. */
export function pegRate(from: string, to: string): number | undefined {
  const perEuro = (code: string) => (code === "eur" ? 1 : EUR_PEGS[code])
  const a = perEuro(from)
  const b = perEuro(to)
  return a && b ? b / a : undefined
}

export function convert(amount: number, rate: number, currency: string): number {
  const digits = new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).resolvedOptions().maximumFractionDigits ?? 2
  const factor = 10 ** digits
  return Math.round(amount * rate * factor) / factor
}

/** The extra currencies that have a usable rate. */
export function resolveRates(main: string, wanted: string[], given: Rates = {}): Rates {
  const rates: Rates = {}
  for (const code of wanted.map((c) => c.toLowerCase())) {
    const rate = given[code] > 0 ? given[code] : pegRate(main, code)
    if (code !== main && rate) rates[code] = rate
  }
  return rates
}

export function priceList(amount: number, main: string, rates: Rates) {
  return [
    { currency_code: main, amount },
    ...Object.entries(rates).map(([currency_code, rate]) => ({
      currency_code,
      amount: convert(amount, rate, currency_code),
    })),
  ]
}
