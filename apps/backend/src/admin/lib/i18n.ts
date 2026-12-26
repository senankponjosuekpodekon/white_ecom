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

const ORDER_STATUS: Record<Lang, Record<string, string>> = {
  fr: { pending: "En attente", completed: "Terminée", canceled: "Annulée", draft: "Brouillon", archived: "Archivée", requires_action: "Action requise" },
  en: { pending: "Pending", completed: "Completed", canceled: "Canceled", draft: "Draft", archived: "Archived", requires_action: "Action required" },
  de: { pending: "Ausstehend", completed: "Abgeschlossen", canceled: "Storniert", draft: "Entwurf", archived: "Archiviert", requires_action: "Aktion erforderlich" },
  es: { pending: "Pendiente", completed: "Completado", canceled: "Cancelado", draft: "Borrador", archived: "Archivado", requires_action: "Requiere acción" },
  pt: { pending: "Pendente", completed: "Concluído", canceled: "Cancelado", draft: "Rascunho", archived: "Arquivado", requires_action: "Ação necessária" },
}

export const orderStatus = (status: string, lang: Lang) => ORDER_STATUS[lang][status] ?? status
