// Merchant pages are written in the store's language.
export const LANGS = ["fr", "en", "de", "es", "pt"] as const
export type Lang = (typeof LANGS)[number]

export const pick = <T>(texts: Record<Lang, T>, lang: unknown): T =>
  texts[LANGS.includes(lang as Lang) ? (lang as Lang) : "en"]

export async function api(path: string, body?: unknown) {
  const res = await fetch(path, {
    credentials: "include",
    method: body ? "POST" : "GET",
    ...(body
      ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : {}),
  })
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) }
}

export const money = (amount: number, currency: string, lang: string) =>
  new Intl.NumberFormat(lang, { style: "currency", currency: currency.toUpperCase() }).format(amount)
