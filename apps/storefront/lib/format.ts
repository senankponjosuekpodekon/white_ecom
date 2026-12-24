export function formatPrice(amount: number, currency: string, locale = "fr-FR") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount)
}

/** Tax contained in a tax-inclusive amount. */
export function includedTax(total: number, rate: number): number {
  return (total * rate) / (100 + rate);
}
