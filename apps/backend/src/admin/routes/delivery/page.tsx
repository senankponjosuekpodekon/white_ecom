import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Label, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { invalid: "Saisissez des frais de livraison valides", title: "Livraison, devises et taxes", unavailable: "Réglages indisponibles", saved: "Réglages enregistrés", refused: "Enregistrement refusé", fee: "Frais de livraison", abroad: "Frais vers l'étranger", tax: "Taxe incluse dans vos prix (%)", taxName: "Nom de la taxe (TVA, VAT, IVA…)", taxRates: "Taux par pays de livraison (ex. FR=20, DE=19)", fill: "Préremplir les taux standard de l'UE", asOf: "Taux au 17/12/2026. Vérifiez ceux qui vous concernent avant d'enregistrer.", save: "Enregistrer" },
  en: { invalid: "Enter valid delivery fees", title: "Delivery, currencies and taxes", unavailable: "Settings unavailable", saved: "Settings saved", refused: "Could not save", fee: "Delivery fee", abroad: "Fee for delivery abroad", tax: "Tax included in your prices (%)", taxName: "Tax name (TVA, VAT, IVA…)", taxRates: "Rates by delivery country (e.g. FR=20, DE=19)", fill: "Fill in the standard EU rates", asOf: "Rates as of 17 December 2026. Check the ones that apply to you before saving.", save: "Save" },
  de: { invalid: "Geben Sie gültige Versandkosten ein", title: "Versand, Währungen und Steuern", unavailable: "Einstellungen nicht verfügbar", saved: "Einstellungen gespeichert", refused: "Speichern abgelehnt", fee: "Versandkosten", abroad: "Versandkosten ins Ausland", tax: "In Ihren Preisen enthaltene Steuer (%)", taxName: "Name der Steuer (MwSt., VAT, IVA…)", taxRates: "Sätze nach Lieferland (z. B. FR=20, DE=19)", fill: "EU-Standardsätze einsetzen", asOf: "Sätze mit Stand 17.12.2026. Prüfen Sie die für Sie geltenden vor dem Speichern.", save: "Speichern" },
  es: { invalid: "Introduzca gastos de envío válidos", title: "Envío, monedas e impuestos", unavailable: "Ajustes no disponibles", saved: "Ajustes guardados", refused: "No se pudo guardar", fee: "Gastos de envío", abroad: "Gastos de envío al extranjero", tax: "Impuesto incluido en sus precios (%)", taxName: "Nombre del impuesto (TVA, VAT, IVA…)", taxRates: "Tipos por país de entrega (ej. FR=20, DE=19)", fill: "Rellenar con los tipos estándar de la UE", asOf: "Tipos a 17/12/2026. Compruebe los que le afecten antes de guardar.", save: "Guardar" },
  pt: { invalid: "Informe taxas de entrega válidas", title: "Entrega, moedas e impostos", unavailable: "Configurações indisponíveis", saved: "Configurações salvas", refused: "Não foi possível salvar", fee: "Taxa de entrega", abroad: "Taxa de entrega para o exterior", tax: "Imposto incluído nos seus preços (%)", taxName: "Nome do imposto (TVA, VAT, IVA…)", taxRates: "Alíquotas por país de entrega (ex. FR=20, DE=19)", fill: "Preencher as alíquotas padrão da UE", asOf: "Alíquotas em 17/12/2026. Verifique as que se aplicam a você antes de salvar.", save: "Salvar" },
}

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
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [form, setForm] = useState<Settings | null>(null)
  const [missing, setMissing] = useState("")

  useEffect(() => {
    fetch("/admin/delivery", { credentials: "include" }).then(async (res) => {
      const d = await res.json()
      if (!res.ok) return setMissing(d.error ?? "unavailable")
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
      toast.error(t.invalid)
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
    if (res.ok) toast.success(t.saved)
    else toast.error(t.refused)
  }

  const field = (id: string, label: string, value: string, onChange: (v: string) => void, type = "number") => (
    <div className="flex flex-col gap-1" key={id}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} min={0} step="any" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )

  return (
    <Container className="flex max-w-md flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      {missing && <Text>{missing === "unavailable" ? t.unavailable : missing}</Text>}
      {form && (
        <>
          {field("fee", `${t.fee} (${form.currency})`, form.fee, (fee) => setForm({ ...form, fee }))}
          {form.abroad !== null &&
            field("abroad", `${t.abroad} (${form.currency})`, form.abroad, (abroad) => setForm({ ...form, abroad }))}
          {Object.entries(form.rates).map(([code, value]) =>
            field(`rate-${code}`, `1 ${form.currency} = … ${code.toUpperCase()}`, value, (v) =>
              setForm({ ...form, rates: { ...form.rates, [code]: v } })
            )
          )}
          {field("tax", t.tax, form.taxRate, (taxRate) => setForm({ ...form, taxRate }))}
          {field("taxName", t.taxName, form.taxName, (taxName) => setForm({ ...form, taxName }), "text")}
          {field("taxRates", t.taxRates, form.taxRates, (taxRates) => setForm({ ...form, taxRates }), "text")}
          <Button variant="secondary" onClick={() => setForm({ ...form, taxRates: form.euRates })}>
            {t.fill}
          </Button>
          <Text size="small">{t.asOf}</Text>
          <Button onClick={save}>{t.save}</Button>
        </>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Livraison et taxes / Delivery and taxes" })

export default DeliveryPage
