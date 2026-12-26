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

// Standard VAT rates of the 27 EU states as of 2026-12-17 (European Commission
// TEDB, through the eu-vat-rates-data package). The merchant checks them.
export const EU_STANDARD_RATES: Record<string, number> = { at: 20, be: 21, bg: 20, cy: 19, cz: 21, de: 19, dk: 25, ee: 24, es: 21, fi: 25.5, fr: 20, gr: 24, hr: 25, hu: 27, ie: 23, it: 22, lt: 21, lu: 17, lv: 21, mt: 18, nl: 21, pl: 23, pt: 23, ro: 21, se: 25, si: 22, sk: 23 }

export function taxFor(config: TaxSettings, country?: string | null) {
  const rate = config.taxRates?.[country?.toLowerCase() ?? ""] ?? config.taxRate
  return rate ? { rate: Number(rate), name: config.taxName || "VAT" } : undefined
}
