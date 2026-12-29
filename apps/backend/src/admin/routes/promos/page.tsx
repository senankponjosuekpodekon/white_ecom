import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { api, money, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Codes promo et remises", code: "Code (ex. BIENVENUE10), vide = remise automatique", value: "Valeur", percent: "Pourcentage (%)", fixed: "Montant fixe", ship: "Livraison offerte", min: "Panier minimum (facultatif)", from: "Début (facultatif)", to: "Fin (facultatif)", limit: "Nombre d'utilisations max. (facultatif)", add: "Créer", del: "Supprimer", none: "Aucune remise.", auto: "Automatique", atLeast: "dès {v}", used: "{u} / {l} utilisations", taken: "Ce code existe déjà, choisissez-en un autre.", failed: "Vérifiez le code, la valeur et les dates." },
  en: { title: "Discount codes and offers", code: "Code (e.g. WELCOME10), empty = automatic", value: "Value", percent: "Percentage (%)", fixed: "Fixed amount", ship: "Free delivery", min: "Minimum basket (optional)", from: "Starts (optional)", to: "Ends (optional)", limit: "Maximum uses (optional)", add: "Create", del: "Delete", none: "No discounts yet.", auto: "Automatic", atLeast: "from {v}", used: "{u} / {l} uses", taken: "This code already exists, pick another.", failed: "Check the code, value and dates." },
  de: { title: "Rabattcodes und Aktionen", code: "Code (z. B. WILLKOMMEN10), leer = automatisch", value: "Wert", percent: "Prozent (%)", fixed: "Fester Betrag", ship: "Kostenlose Lieferung", min: "Mindestwarenwert (optional)", from: "Beginn (optional)", to: "Ende (optional)", limit: "Maximale Einlösungen (optional)", add: "Erstellen", del: "Löschen", none: "Noch keine Rabatte.", auto: "Automatisch", atLeast: "ab {v}", used: "{u} / {l} Einlösungen", taken: "Diesen Code gibt es bereits.", failed: "Prüfen Sie Code, Wert und Daten." },
  es: { title: "Códigos y ofertas", code: "Código (ej. BIENVENIDA10), vacío = automático", value: "Valor", percent: "Porcentaje (%)", fixed: "Importe fijo", ship: "Envío gratis", min: "Compra mínima (opcional)", from: "Inicio (opcional)", to: "Fin (opcional)", limit: "Usos máximos (opcional)", add: "Crear", del: "Eliminar", none: "Aún no hay descuentos.", auto: "Automático", atLeast: "desde {v}", used: "{u} / {l} usos", taken: "Este código ya existe.", failed: "Revise el código, el valor y las fechas." },
  pt: { title: "Códigos e ofertas", code: "Código (ex. BEMVINDO10), vazio = automático", value: "Valor", percent: "Percentagem (%)", fixed: "Valor fixo", ship: "Entrega grátis", min: "Compra mínima (opcional)", from: "Início (opcional)", to: "Fim (opcional)", limit: "Máximo de utilizações (opcional)", add: "Criar", del: "Excluir", none: "Ainda não há descontos.", auto: "Automático", atLeast: "a partir de {v}", used: "{u} / {l} utilizações", taken: "Este código já existe.", failed: "Verifique o código, o valor e as datas." },
}

type Promo = {
  id: string
  code: string | null
  type: "percentage" | "fixed" | "free_shipping"
  value: number
  min_amount: number
  starts_at: string | null
  ends_at: string | null
  usage_limit: number | null
  used: number
}
type Data = { lang: string; currency: string; promotions: Promo[] }

const empty = { code: "", value: "", min: "", from: "", to: "", limit: "" }

const PromosPage = () => {
  const [data, setData] = useState<Data | null>(null)
  const [form, setForm] = useState(empty)
  const [type, setType] = useState<Promo["type"]>("percentage")

  const load = async () => {
    const res = await api("/admin/shop-promos")
    if (res.ok) setData(res.data)
  }

  useEffect(() => {
    load()
  }, [])

  if (!data) return <Container />
  const t = pick(TEXT, data.lang)
  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })
  const date = (value: string) => new Date(value).toLocaleDateString(data.lang)

  const send = async (body: Record<string, unknown>) => {
    const res = await api("/admin/shop-promos", body)
    if (!res.ok) return toast.error(res.data.error === "taken" ? t.taken : t.failed)
    setForm(empty)
    load()
  }

  const create = () =>
    send({
      action: "create",
      type,
      ...(form.code ? { code: form.code } : {}),
      ...(type !== "free_shipping" ? { value: Number(form.value) } : {}),
      ...(form.min ? { min_amount: Number(form.min) } : {}),
      ...(form.from ? { starts_at: new Date(`${form.from}T00:00:00`).toISOString() } : {}),
      ...(form.to ? { ends_at: new Date(`${form.to}T23:59:59`).toISOString() } : {}),
      ...(form.limit ? { usage_limit: Number(form.limit) } : {}),
    })

  const describe = (p: Promo) =>
    [
      p.type === "percentage" ? `${p.value} %` : p.type === "fixed" ? money(p.value, data.currency, data.lang) : t.ship,
      p.min_amount ? t.atLeast.replace("{v}", money(p.min_amount, data.currency, data.lang)) : "",
      p.starts_at || p.ends_at ? `${p.starts_at ? date(p.starts_at) : "…"} → ${p.ends_at ? date(p.ends_at) : "…"}` : "",
      p.usage_limit ? t.used.replace("{u}", String(p.used)).replace("{l}", String(p.usage_limit)) : "",
    ]
      .filter(Boolean)
      .join(" · ")

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      <Input aria-label={t.code} placeholder={t.code} value={form.code} onChange={set("code")} />
      <div className="flex flex-wrap gap-2">
        <select aria-label="type" className="rounded border px-2 py-1" value={type} onChange={(e) => setType(e.target.value as Promo["type"])}>
          <option value="percentage">{t.percent}</option>
          <option value="fixed">{`${t.fixed} (${data.currency.toUpperCase()})`}</option>
          <option value="free_shipping">{t.ship}</option>
        </select>
        {type !== "free_shipping" && (
          <Input aria-label={t.value} type="number" placeholder={t.value} value={form.value} onChange={set("value")} />
        )}
      </div>
      <Input aria-label={t.min} type="number" placeholder={t.min} value={form.min} onChange={set("min")} />
      <div className="flex flex-wrap gap-2">
        <label className="flex flex-col text-sm">{t.from}<Input type="date" value={form.from} onChange={set("from")} /></label>
        <label className="flex flex-col text-sm">{t.to}<Input type="date" value={form.to} onChange={set("to")} /></label>
      </div>
      <Input aria-label={t.limit} type="number" placeholder={t.limit} value={form.limit} onChange={set("limit")} />
      <Button onClick={create}>{t.add}</Button>
      {!data.promotions.length && <Text>{t.none}</Text>}
      {data.promotions.map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-3 border-t pt-3">
          <div>
            <Text weight="plus">{p.code ?? t.auto}</Text>
            <Text size="small">{describe(p)}</Text>
          </div>
          <Button size="small" variant="danger" onClick={() => send({ action: "delete", id: p.id })}>{t.del}</Button>
        </div>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Promos / Discounts",
  nested: "/products",
  rank: 4,
})

export default PromosPage
