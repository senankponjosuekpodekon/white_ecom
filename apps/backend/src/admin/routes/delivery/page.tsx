import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Label, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Settings = {
  fee: string
  abroad: string | null
  currency: string
  rates: Record<string, string>
  taxRate: string
  taxName: string
  taxRates: string
  euRates: string
}

const DeliveryPage = () => {
  const [form, setForm] = useState<Settings | null>(null)
  const [missing, setMissing] = useState("")

  useEffect(() => {
    fetch("/admin/delivery", { credentials: "include" }).then(async (res) => {
      const d = await res.json()
      if (!res.ok) return setMissing(d.error ?? "Réglages indisponibles")
      setForm({
        fee: String(d.fee),
        abroad: d.international_fee === null ? null : String(d.international_fee),
        currency: String(d.currency).toUpperCase(),
        rates: Object.fromEntries(Object.entries(d.rates).map(([k, v]) => [k, String(v)])),
        taxRate: String(d.tax_rate),
        taxName: d.tax_name,
        taxRates: d.tax_rates,
        euRates: d.eu_rates,
      })
    })
  }, [])

  const save = async () => {
    if (!form) return
    const validAmount = (value: string) => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0
    if (!validAmount(form.fee) || (form.abroad !== null && !validAmount(form.abroad))) {
      toast.error("Saisissez des frais de livraison valides")
      return
    }
    const res = await fetch("/admin/delivery", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fee: Number(form.fee),
        ...(form.abroad ? { international_fee: Number(form.abroad) } : {}),
        rates: Object.fromEntries(
          Object.entries(form.rates).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Number(v)])
        ),
        tax_rate: Number(form.taxRate || 0),
        tax_name: form.taxName,
        tax_rates: form.taxRates,
      }),
    })
    if (res.ok) toast.success("Réglages enregistrés")
    else toast.error("Enregistrement refusé")
  }

  const field = (id: string, label: string, value: string, onChange: (v: string) => void, type = "number") => (
    <div className="flex flex-col gap-1" key={id}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} min={0} step="any" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )

  return (
    <Container className="flex max-w-md flex-col gap-4">
      <Heading level="h1">Livraison, devises et taxes</Heading>
      {missing && <Text>{missing}</Text>}
      {form && (
        <>
          {field("fee", `Frais de livraison (${form.currency})`, form.fee, (fee) => setForm({ ...form, fee }))}
          {form.abroad !== null &&
            field("abroad", `Frais vers l'étranger (${form.currency})`, form.abroad, (abroad) => setForm({ ...form, abroad }))}
          {Object.entries(form.rates).map(([code, value]) =>
            field(`rate-${code}`, `1 ${form.currency} = … ${code.toUpperCase()}`, value, (v) =>
              setForm({ ...form, rates: { ...form.rates, [code]: v } })
            )
          )}
          {field("tax", "Taxe incluse dans vos prix (%)", form.taxRate, (taxRate) => setForm({ ...form, taxRate }))}
          {field("taxName", "Nom de la taxe (TVA, VAT, IVA…)", form.taxName, (taxName) => setForm({ ...form, taxName }), "text")}
          {field("taxRates", "Taux par pays de livraison (ex. FR=20, DE=19)", form.taxRates, (taxRates) => setForm({ ...form, taxRates }), "text")}
          <Button variant="secondary" onClick={() => setForm({ ...form, taxRates: form.euRates })}>
            Préremplir les taux standard de l'UE
          </Button>
          <Text size="small">Taux au 17/12/2026. Vérifiez ceux qui vous concernent avant d'enregistrer.</Text>
          <Button onClick={save}>Enregistrer</Button>
        </>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Livraison et taxes" })

export default DeliveryPage
