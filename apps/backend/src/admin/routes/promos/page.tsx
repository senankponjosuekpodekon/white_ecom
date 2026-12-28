import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { api, money, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Codes promo", code: "Code (ex. BIENVENUE10)", value: "Valeur", percent: "Pourcentage", fixed: "Montant fixe", add: "Créer", del: "Supprimer", none: "Aucun code.", taken: "Ce code existe déjà, choisissez-en un autre.", failed: "Code ou valeur invalide." },
  en: { title: "Discount codes", code: "Code (e.g. WELCOME10)", value: "Value", percent: "Percentage", fixed: "Fixed amount", add: "Create", del: "Delete", none: "No codes yet.", taken: "This code already exists, pick another.", failed: "Invalid code or value." },
  de: { title: "Rabattcodes", code: "Code (z. B. WILLKOMMEN10)", value: "Wert", percent: "Prozent", fixed: "Fester Betrag", add: "Erstellen", del: "Löschen", none: "Noch keine Codes.", taken: "Diesen Code gibt es bereits.", failed: "Ungültiger Code oder Wert." },
  es: { title: "Códigos de descuento", code: "Código (ej. BIENVENIDA10)", value: "Valor", percent: "Porcentaje", fixed: "Importe fijo", add: "Crear", del: "Eliminar", none: "Aún no hay códigos.", taken: "Este código ya existe.", failed: "Código o valor no válido." },
  pt: { title: "Códigos de desconto", code: "Código (ex. BEMVINDO10)", value: "Valor", percent: "Percentagem", fixed: "Valor fixo", add: "Criar", del: "Excluir", none: "Ainda não há códigos.", taken: "Este código já existe.", failed: "Código ou valor inválido." },
}

type Promo = { id: string; code: string; type: "percentage" | "fixed"; value: number }
type Data = { lang: string; currency: string; promotions: Promo[] }

const PromosPage = () => {
  const [data, setData] = useState<Data | null>(null)
  const [code, setCode] = useState("")
  const [value, setValue] = useState("")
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

  const send = async (body: Record<string, unknown>) => {
    const res = await api("/admin/shop-promos", body)
    if (!res.ok) return toast.error(res.data.error === "taken" ? t.taken : t.failed)
    setCode("")
    setValue("")
    load()
  }

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      <div className="flex flex-wrap gap-2">
        <Input aria-label={t.code} placeholder={t.code} value={code} onChange={(e) => setCode(e.target.value)} />
        <Input aria-label={t.value} type="number" placeholder={t.value} value={value} onChange={(e) => setValue(e.target.value)} />
        <Button variant="secondary" onClick={() => setType(type === "percentage" ? "fixed" : "percentage")}>
          {type === "percentage" ? `${t.percent} (%)` : `${t.fixed} (${data.currency.toUpperCase()})`}
        </Button>
        <Button onClick={() => send({ action: "create", code, type, value: Number(value) })}>{t.add}</Button>
      </div>
      {!data.promotions.length && <Text>{t.none}</Text>}
      {data.promotions.map((p) => (
        <div key={p.id} className="flex items-center justify-between border-t pt-3">
          <Text weight="plus">
            {p.code} · {p.type === "percentage" ? `${p.value} %` : money(p.value, data.currency, data.lang)}
          </Text>
          <Button size="small" variant="danger" onClick={() => send({ action: "delete", id: p.id })}>{t.del}</Button>
        </div>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Codes promo / Discounts" })

export default PromosPage
