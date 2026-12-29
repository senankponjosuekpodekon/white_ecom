import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { api, money, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Mes clients", orders: "commande(s)", none: "Aucun client pour le moment." },
  en: { title: "My customers", orders: "order(s)", none: "No customers yet." },
  de: { title: "Meine Kunden", orders: "Bestellung(en)", none: "Noch keine Kunden." },
  es: { title: "Mis clientes", orders: "pedido(s)", none: "Aún no hay clientes." },
  pt: { title: "Meus clientes", orders: "pedido(s)", none: "Ainda não há clientes." },
}

type Customer = { email: string; name: string; phone: string; country: string; orders: number; spent: Record<string, number> }

const CustomersPage = () => {
  const [data, setData] = useState<{ lang: string; customers: Customer[] } | null>(null)

  useEffect(() => {
    api("/admin/shop-customers").then((res) => res.ok && setData(res.data))
  }, [])

  if (!data) return <Container />
  const t = pick(TEXT, data.lang)

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      {!data.customers.length && <Text>{t.none}</Text>}
      {data.customers.map((c) => (
        <div key={c.email} className="border-t pt-3">
          <Text weight="plus">{c.name || c.email}</Text>
          <Text size="small">{[c.email, c.phone, c.country].filter(Boolean).join(" · ")}</Text>
          <Text size="small">
            {c.orders} {t.orders} ·{" "}
            {Object.entries(c.spent).map(([code, total]) => money(total, code, data.lang)).join(" + ")}
          </Text>
        </div>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Mes clients / My customers", rank: 2 })

export default CustomersPage
