"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useLocale, useTranslations } from "next-intl"
import { medusaClientAuth } from "@/lib/medusa-client"

type Access = { token?: string; order_id?: string }
type Order = {
  number: number
  closed: boolean
  items: { id: string; title: string; quantity: number }[]
  return: { status: string; note?: string } | null
}

const field = "w-full rounded border border-[var(--color-border)] bg-transparent p-2 text-[var(--color-foreground)]"

/** The return of one order: what was asked, or the form to ask. */
export function ReturnRequest({ access }: { access: Access }) {
  const t = useTranslations("returnRequest")
  const [order, setOrder] = useState<Order | null>(null)
  const [missing, setMissing] = useState(false)
  const [chosen, setChosen] = useState<Record<string, number>>({})
  const [reason, setReason] = useState("")
  const [state, setState] = useState<"idle" | "busy" | "error">("idle")
  const query = new URLSearchParams(access as Record<string, string>).toString()

  useEffect(() => {
    medusaClientAuth.client
      .fetch<{ order: Order }>(`/store/shop-returns?${query}`)
      .then((data) => setOrder(data.order))
      .catch(() => setMissing(true))
  }, [query])

  if (missing) return access.token ? <p className="text-[var(--color-muted)]">{t("invalidLink")}</p> : null
  if (!order) return null

  if (order.return) {
    return (
      <div className="card-design p-6 text-sm text-[var(--color-foreground)]">
        <h2 className="font-heading font-semibold mb-2">{t("title")}</h2>
        <p>{t(`status.${order.return.status}`)}</p>
        {order.return.note && <p className="text-[var(--color-muted)] mt-2">{order.return.note}</p>}
      </div>
    )
  }
  if (order.closed) return null

  const items = Object.entries(chosen)
    .filter(([, quantity]) => quantity > 0)
    .map(([id, quantity]) => ({ id, quantity }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setState("busy")
    try {
      const data = await medusaClientAuth.client.fetch<{ return: Order["return"] }>("/store/shop-returns", {
        method: "POST",
        body: { ...access, items, reason },
      })
      setOrder({ ...order, return: data.return })
      setState("idle")
    } catch {
      setState("error")
    }
  }

  return (
    <form onSubmit={submit} className="card-design p-6 text-sm text-[var(--color-foreground)] space-y-3">
      <h2 className="font-heading font-semibold">{t("title")}</h2>
      <p className="text-[var(--color-muted)]">{t("choose", { number: order.number })}</p>
      {order.items.map((item) => (
        <label key={item.id} className="flex items-center justify-between gap-3">
          <span>{item.title}</span>
          <select
            className="rounded border border-[var(--color-border)] bg-transparent p-1"
            value={chosen[item.id] ?? 0}
            onChange={(e) => setChosen({ ...chosen, [item.id]: Number(e.target.value) })}
          >
            {Array.from({ length: item.quantity + 1 }, (_, n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      ))}
      <label className="block">
        {t("reason")}
        <textarea className={field} required minLength={3} maxLength={1000} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      {state === "error" && <p role="alert">{t("error")}</p>}
      <button type="submit" className="btn-primary" disabled={!items.length || state === "busy"}>
        {t("send")}
      </button>
    </form>
  )
}

/** For a buyer without an account: the link goes to the address of the order. */
export function ReturnLinkForm() {
  const t = useTranslations("returnRequest")
  const locale = useLocale()
  const [number, setNumber] = useState("")
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle")

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setState("busy")
    try {
      await medusaClientAuth.client.fetch("/store/shop-returns/link", {
        method: "POST",
        body: { number: Number(number.replace("#", "")), email, locale },
      })
      setState("sent")
    } catch {
      setState("error")
    }
  }

  return (
    <form onSubmit={submit} className="card-design p-6 text-sm text-[var(--color-foreground)] space-y-3">
      <h2 className="font-heading font-semibold">{t("title")}</h2>
      {state === "sent" ? (
        <p role="status">{t("sent")}</p>
      ) : (
        <>
          <p className="text-[var(--color-muted)]">{t("intro")}</p>
          <label className="block">
            {t("number")}
            <input className={field} required inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} />
          </label>
          <label className="block">
            {t("email")}
            <input className={field} required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {state === "error" && <p role="alert">{t("error")}</p>}
          <button type="submit" className="btn-primary" disabled={state === "busy"}>{t("receive")}</button>
        </>
      )}
    </form>
  )
}
