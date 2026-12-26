import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { api, money, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Mon abonnement", month: "par mois", until: "Payé jusqu'au", trial: "La période d'essai démarre à la livraison.", pay: "Payer un mois", history: "Paiements", free: "Aucun abonnement à payer." },
  en: { title: "My subscription", month: "per month", until: "Paid until", trial: "The trial starts at delivery.", pay: "Pay one month", history: "Payments", free: "No subscription to pay." },
  de: { title: "Mein Abonnement", month: "pro Monat", until: "Bezahlt bis", trial: "Die Testphase beginnt mit der Übergabe.", pay: "Einen Monat bezahlen", history: "Zahlungen", free: "Kein Abonnement zu bezahlen." },
  es: { title: "Mi suscripción", month: "al mes", until: "Pagado hasta", trial: "La prueba empieza con la entrega.", pay: "Pagar un mes", history: "Pagos", free: "No hay suscripción que pagar." },
  pt: { title: "Minha assinatura", month: "por mês", until: "Pago até", trial: "O teste começa na entrega.", pay: "Pagar um mês", history: "Pagamentos", free: "Nenhuma assinatura a pagar." },
}

type Data = {
  lang: string
  fee: number
  currency: string
  paidUntil: string | null
  link: string | null
  payments: { at: string; amount: number; currency: string; method: string }[]
}

const SubscriptionPage = () => {
  const [data, setData] = useState<Data | null>(null)

  useEffect(() => {
    api("/admin/shop-billing").then((res) => res.ok && setData(res.data))
  }, [])

  if (!data) return <Container />
  const t = pick(TEXT, data.lang)

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      {!data.fee ? (
        <Text>{t.free}</Text>
      ) : (
        <>
          <Text>{money(data.fee, data.currency, data.lang)} {t.month}</Text>
          <Text>
            {data.paidUntil ? `${t.until} ${new Date(data.paidUntil).toLocaleDateString(data.lang)}` : t.trial}
          </Text>
          <Button onClick={() => window.open(data.link!, "_blank", "noopener")}>{t.pay}</Button>
        </>
      )}
      {!!data.payments.length && <Heading level="h2">{t.history}</Heading>}
      {data.payments.map((p) => (
        <Text key={p.at} className="border-t pt-3">
          {new Date(p.at).toLocaleDateString(data.lang)} · {money(p.amount, p.currency, data.lang)} · {p.method}
        </Text>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Abonnement / Subscription" })

export default SubscriptionPage
