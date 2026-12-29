import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Badge, Button, Container, Heading, Input, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { api, money, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Retours", empty: "Aucune demande de retour.", approve: "Accepter", refuse: "Refuser", receive: "Articles reçus", refund: "Rembourser", manual: "J'ai déjà remboursé", note: "Message à l'acheteur (facultatif)", amount: "Montant", done: "Enregistré", order: "Commande", requested: "À traiter", approved: "Accepté", refused: "Refusé", received: "Reçu", refunded: "Remboursé", "not-paid": "Cette commande n'est pas payée : rien à rembourser.", "manual-required": "Remboursez depuis votre moyen de paiement, puis cliquez sur « J'ai déjà remboursé ».", error: "L'opération a échoué" },
  en: { title: "Returns", empty: "No return request.", approve: "Accept", refuse: "Decline", receive: "Articles received", refund: "Refund", manual: "I have already refunded", note: "Message to the buyer (optional)", amount: "Amount", done: "Saved", order: "Order", requested: "To handle", approved: "Accepted", refused: "Declined", received: "Received", refunded: "Refunded", "not-paid": "This order is not paid: nothing to refund.", "manual-required": "Refund from your payment account, then click “I have already refunded”.", error: "The operation failed" },
  de: { title: "Rücksendungen", empty: "Keine Rücksendeanfrage.", approve: "Annehmen", refuse: "Ablehnen", receive: "Artikel erhalten", refund: "Erstatten", manual: "Bereits erstattet", note: "Nachricht an den Käufer (optional)", amount: "Betrag", done: "Gespeichert", order: "Bestellung", requested: "Offen", approved: "Angenommen", refused: "Abgelehnt", received: "Erhalten", refunded: "Erstattet", "not-paid": "Diese Bestellung ist nicht bezahlt: nichts zu erstatten.", "manual-required": "Erstatten Sie über Ihr Zahlungskonto und klicken Sie dann auf „Bereits erstattet“.", error: "Der Vorgang ist fehlgeschlagen" },
  es: { title: "Devoluciones", empty: "Ninguna solicitud de devolución.", approve: "Aceptar", refuse: "Rechazar", receive: "Artículos recibidos", refund: "Reembolsar", manual: "Ya he reembolsado", note: "Mensaje al comprador (opcional)", amount: "Importe", done: "Guardado", order: "Pedido", requested: "Por tratar", approved: "Aceptada", refused: "Rechazada", received: "Recibida", refunded: "Reembolsada", "not-paid": "Este pedido no está pagado: no hay nada que reembolsar.", "manual-required": "Reembolse desde su medio de pago y pulse «Ya he reembolsado».", error: "La operación ha fallado" },
  pt: { title: "Devoluções", empty: "Nenhum pedido de devolução.", approve: "Aceitar", refuse: "Recusar", receive: "Artigos recebidos", refund: "Reembolsar", manual: "Já reembolsei", note: "Mensagem ao comprador (opcional)", amount: "Montante", done: "Guardado", order: "Encomenda", requested: "Por tratar", approved: "Aceite", refused: "Recusado", received: "Recebido", refunded: "Reembolsado", "not-paid": "Esta encomenda não está paga: nada a reembolsar.", "manual-required": "Reembolse a partir do seu meio de pagamento e clique em «Já reembolsei».", error: "A operação falhou" },
}

type Status = "requested" | "approved" | "refused" | "received" | "refunded"
type Row = {
  order_id: string
  number: number
  email: string
  currency: string
  status: Status
  items: { id: string; title: string; quantity: number }[]
  reason: string
  value: number
  refunded?: number
  received?: boolean
  restocked?: boolean
}

const ACTIONS: Record<Status, ("approve" | "refuse" | "receive" | "refund" | "refund-manual")[]> = {
  requested: ["approve", "refuse"],
  approved: ["receive", "refund", "refund-manual", "refuse"],
  received: ["refund", "refund-manual"],
  refused: [],
  refunded: [],
}

const Card = ({ row, lang, t, reload }: { row: Row; lang: string; t: (typeof TEXT)["en"]; reload: () => void }) => {
  const [note, setNote] = useState("")
  const [amount, setAmount] = useState(String(row.value))
  const [busy, setBusy] = useState(false)
  const actions = row.status === "refunded" && !row.received && !row.restocked ? ["receive" as const] : ACTIONS[row.status]
  const run = async (action: (typeof actions)[number]) => {
    setBusy(true)
    const refund = action.startsWith("refund")
    const result = await api("/admin/shop-returns", {
      order_id: row.order_id,
      action,
      ...(note ? { note } : {}),
      ...(refund ? { amount: Number(amount.replace(",", ".")) } : {}),
    }).catch(() => null)
    setBusy(false)
    if (result?.ok) {
      toast.success(t.done)
      reload()
    } else {
      toast.error(t[result?.data.error as "not-paid" | "manual-required"] ?? t.error)
    }
  }
  const label = { approve: t.approve, refuse: t.refuse, receive: t.receive, refund: t.refund, "refund-manual": t.manual }
  return (
    <div className="flex flex-col gap-2 rounded border p-4">
      <div className="flex items-center justify-between gap-2">
        <a className="underline" href={`/app/orders/${row.order_id}`}>{t.order} #{row.number}</a>
        <Badge>{t[row.status]}</Badge>
      </div>
      <Text size="small">{row.email}</Text>
      {row.items.map((item) => (
        <Text key={item.id}>{item.quantity} × {item.title}</Text>
      ))}
      <Text size="small" className="whitespace-pre-wrap">« {row.reason} »</Text>
      <Text size="small">{money(row.refunded ?? row.value, row.currency, lang)}</Text>
      {actions.length > 0 && (
        <>
          <Input aria-label={t.note} placeholder={t.note} value={note} onChange={(e) => setNote(e.target.value)} />
          {actions.includes("refund") && (
            <Input aria-label={t.amount} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          )}
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <Button key={action} size="small" variant="secondary" disabled={busy} onClick={() => run(action)}>
                {label[action]}
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

const ReturnsPage = () => {
  const [data, setData] = useState<{ lang: string; returns: Row[] } | null>(null)
  const load = useCallback(() => {
    api("/admin/shop-returns").then((r) => r.ok && setData(r.data)).catch(() => undefined)
  }, [])
  useEffect(load, [load])
  if (!data?.returns) return null
  const t = pick(TEXT, data.lang)
  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      {data.returns.length === 0 && <Text>{t.empty}</Text>}
      {data.returns.map((row) => (
        <Card key={`${row.order_id}-${row.status}`} row={row} lang={data.lang} t={t} reload={load} />
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Retours / Returns",
  nested: "/orders",
  rank: 2,
})

export default ReturnsPage
