// Prices include tax; the rate shown depends on the delivery country.
export type TaxSettings = {
  taxRate?: number
  taxName?: string
  taxRates?: Record<string, number>
}

/** "FR=20, DE:19" → { fr: 20, de: 19 }; null when something cannot be read. */
export function parseTaxRates(text: string): Record<string, number> | null {
  const rates: Record<string, number> = {}
  for (const entry of text.split(/[;\n]|,(?=\s*[a-z]{2}\s*[=:])/i)) {
    if (!entry.trim()) continue
    const match = /^\s*([a-z]{2})\s*[=:]\s*(\d{1,3}(?:[.,]\d{1,3})?)\s*%?\s*$/i.exec(entry)
    const rate = match ? Number(match[2].replace(",", ".")) : NaN
    if (!match || rate > 100) return null
    rates[match[1].toLowerCase()] = rate
  }
  return rates
}

export const formatTaxRates = (rates: Record<string, number> = {}) =>
  Object.entries(rates)
    .map(([country, rate]) => `${country.toUpperCase()}=${rate}`)
    .join(", ")

export function taxFor(config: TaxSettings, country?: string | null) {
  const rate = config.taxRates?.[country?.toLowerCase() ?? ""] ?? config.taxRate
  return rate ? { rate: Number(rate), name: config.taxName || "VAT" } : undefined
}
