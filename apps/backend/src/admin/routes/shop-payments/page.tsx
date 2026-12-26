import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Badge, Button, Checkbox, Container, Heading, Input, Label, Text, Textarea, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { api, money, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Paiements", how: "Comment vos acheteurs paient", cod: "Paiement à la livraison", transfer: "Virement ou mobile money", instructions: "Instructions affichées à l'acheteur (numéro, RIB, référence à indiquer)", online: "Paiement en ligne : votre propre compte, l'argent vous arrive directement", sandbox: "Mode test", saved: "Enregistré (laisser vide pour conserver)", only: "Devises acceptées", save: "Enregistrer", done: "Enregistré", orders: "Dernières commandes", none: "Aucune commande.", paid: "Payée", unpaid: "En attente de paiement", refunded: "Remboursée", received: "Paiement reçu", check: "Vérifier", refund: "Rembourser", confirmPaid: "Confirmer avoir reçu cet argent ?", confirmRefund: "Rembourser cette commande en entier ?", manualRefund: "Ce moyen de paiement ne permet pas de remboursement automatique. Avez-vous déjà rendu l'argent ?", failed: "Opération refusée", notYet: "Paiement non confirmé par le prestataire." },
  en: { title: "Payments", how: "How your buyers pay", cod: "Cash on delivery", transfer: "Bank transfer or mobile money", instructions: "Instructions shown to the buyer (number, IBAN, reference to quote)", online: "Online payment: your own account, the money goes straight to you", sandbox: "Test mode", saved: "Saved (leave blank to keep)", only: "Currencies accepted", save: "Save", done: "Saved", orders: "Latest orders", none: "No orders yet.", paid: "Paid", unpaid: "Awaiting payment", refunded: "Refunded", received: "Payment received", check: "Check", refund: "Refund", confirmPaid: "Confirm you received this money?", confirmRefund: "Refund this order in full?", manualRefund: "This method cannot be refunded automatically. Have you already sent the money back?", failed: "Refused", notYet: "The provider has not confirmed the payment." },
  de: { title: "Zahlungen", how: "So bezahlen Ihre Käufer", cod: "Zahlung bei Lieferung", transfer: "Überweisung oder Mobile Money", instructions: "Hinweise für den Käufer (Nummer, IBAN, Verwendungszweck)", online: "Online-Zahlung: Ihr eigenes Konto, das Geld geht direkt an Sie", sandbox: "Testmodus", saved: "Gespeichert (leer lassen, um zu behalten)", only: "Akzeptierte Währungen", save: "Speichern", done: "Gespeichert", orders: "Letzte Bestellungen", none: "Noch keine Bestellungen.", paid: "Bezahlt", unpaid: "Zahlung ausstehend", refunded: "Erstattet", received: "Zahlung erhalten", check: "Prüfen", refund: "Erstatten", confirmPaid: "Bestätigen Sie den Zahlungseingang?", confirmRefund: "Diese Bestellung vollständig erstatten?", manualRefund: "Diese Zahlungsart kann nicht automatisch erstattet werden. Haben Sie das Geld bereits zurückgezahlt?", failed: "Abgelehnt", notYet: "Der Anbieter hat die Zahlung nicht bestätigt." },
  es: { title: "Pagos", how: "Cómo pagan sus compradores", cod: "Pago contra entrega", transfer: "Transferencia o dinero móvil", instructions: "Instrucciones para el comprador (número, IBAN, referencia)", online: "Pago en línea: su propia cuenta, el dinero le llega directamente", sandbox: "Modo de prueba", saved: "Guardado (dejar vacío para conservar)", only: "Monedas aceptadas", save: "Guardar", done: "Guardado", orders: "Últimos pedidos", none: "Aún no hay pedidos.", paid: "Pagado", unpaid: "Pendiente de pago", refunded: "Reembolsado", received: "Pago recibido", check: "Comprobar", refund: "Reembolsar", confirmPaid: "¿Confirma que recibió este dinero?", confirmRefund: "¿Reembolsar este pedido por completo?", manualRefund: "Este medio no permite reembolso automático. ¿Ya devolvió el dinero?", failed: "Rechazado", notYet: "El proveedor no ha confirmado el pago." },
  pt: { title: "Pagamentos", how: "Como seus compradores pagam", cod: "Pagamento na entrega", transfer: "Transferência ou mobile money", instructions: "Instruções para o comprador (número, IBAN, referência)", online: "Pagamento on-line: sua própria conta, o dinheiro vai direto para você", sandbox: "Modo de teste", saved: "Salvo (deixe em branco para manter)", only: "Moedas aceitas", save: "Salvar", done: "Salvo", orders: "Últimos pedidos", none: "Ainda não há pedidos.", paid: "Pago", unpaid: "Aguardando pagamento", refunded: "Reembolsado", received: "Pagamento recebido", check: "Verificar", refund: "Reembolsar", confirmPaid: "Confirma que recebeu este dinheiro?", confirmRefund: "Reembolsar este pedido integralmente?", manualRefund: "Este meio não permite reembolso automático. Você já devolveu o dinheiro?", failed: "Recusado", notYet: "O provedor não confirmou o pagamento." },
}

type Field = { name: string; label: string; secret: boolean; set: boolean }
type Gateway = { id: string; label: string; usable: boolean; currencies: string[] | null; enabled: boolean; sandbox: boolean; fields: Field[] }
type Order = { id: string; number: number; email: string; total: number; currency: string; method: string | null; paid: boolean; refunded: boolean }
type Data = { lang: string; cod: boolean; transfer: boolean; instructions: string; gateways: Gateway[]; orders: Order[] }

const PaymentsPage = () => {
  const [data, setData] = useState<Data | null>(null)
  const [keys, setKeys] = useState<Record<string, Record<string, string>>>({})
  const [error, setError] = useState("")

  const load = async () => {
    const res = await api("/admin/shop-payments")
    if (res.ok) setData(res.data)
    else setError(res.data.error ?? "Unavailable")
  }

  useEffect(() => {
    load()
  }, [])

  if (!data) return <Container><Text>{error}</Text></Container>
  const t = pick(TEXT, data.lang)

  const gateway = (id: string, patch: Partial<Gateway>) =>
    setData({ ...data, gateways: data.gateways.map((g) => (g.id === id ? { ...g, ...patch } : g)) })

  const save = async () => {
    const res = await api("/admin/shop-payments", {
      cod: data.cod,
      transfer: data.transfer,
      instructions: data.instructions,
      online: Object.fromEntries(data.gateways.map((g) => [g.id, { enabled: g.enabled, sandbox: g.sandbox }])),
      keys,
    })
    if (!res.ok) return toast.error(t.failed)
    toast.success(t.done)
    setKeys({})
    load()
  }

  const act = async (order: Order, action: "paid" | "check" | "refund" | "refund-manual") => {
    if (action === "paid" && !window.confirm(t.confirmPaid)) return
    if (action === "refund" && !window.confirm(t.confirmRefund)) return
    const res = await api(`/admin/shop-payments/orders/${order.id}`, { action })
    if (res.data.result === "manual-required") {
      if (window.confirm(t.manualRefund)) await act(order, "refund-manual")
      return
    }
    if (res.data.result === "not-paid" && action === "check") toast.info(t.notYet)
    else if (!res.ok) toast.error(t.failed)
    load()
  }

  const check = (label: string, value: boolean, set: (value: boolean) => void) => (
    <Label className="flex items-center gap-2">
      <Checkbox checked={value} onCheckedChange={(v) => set(v === true)} />
      {label}
    </Label>
  )

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      <Heading level="h2">{t.how}</Heading>
      {check(t.cod, data.cod, (cod) => setData({ ...data, cod }))}
      {check(t.transfer, data.transfer, (transfer) => setData({ ...data, transfer }))}
      {data.transfer && (
        <Textarea
          aria-label={t.instructions}
          placeholder={t.instructions}
          value={data.instructions}
          onChange={(e) => setData({ ...data, instructions: e.target.value })}
        />
      )}
      <Text weight="plus">{t.online}</Text>
      {data.gateways.map((g) => (
        <div key={g.id} className="flex flex-col gap-2 border-t pt-3">
          {check(g.label, g.enabled, (enabled) => gateway(g.id, { enabled }))}
          {!g.usable && g.currencies && (
            <Text size="small">{t.only}: {g.currencies.join(", ").toUpperCase()}</Text>
          )}
          {g.enabled && (
            <>
              {g.fields.map((f) => (
                <Input
                  key={f.name}
                  type={f.secret ? "password" : "text"}
                  autoComplete="off"
                  aria-label={`${g.label} ${f.label}`}
                  placeholder={f.set ? `${f.label}: ${t.saved}` : f.label}
                  value={keys[g.id]?.[f.name] ?? ""}
                  onChange={(e) => setKeys({ ...keys, [g.id]: { ...keys[g.id], [f.name]: e.target.value } })}
                />
              ))}
              {check(t.sandbox, g.sandbox, (sandbox) => gateway(g.id, { sandbox }))}
            </>
          )}
        </div>
      ))}
      <Button onClick={save}>{t.save}</Button>

      <Heading level="h2">{t.orders}</Heading>
      {!data.orders.length && <Text>{t.none}</Text>}
      {data.orders.map((o) => (
        <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <div>
            <Text weight="plus">#{o.number} · {money(o.total, o.currency, data.lang)}</Text>
            <Text size="small">{o.email}{o.method ? ` · ${o.method}` : ""}</Text>
          </div>
          <div className="flex items-center gap-2">
            <Badge color={o.refunded ? "grey" : o.paid ? "green" : "orange"}>
              {o.refunded ? t.refunded : o.paid ? t.paid : t.unpaid}
            </Badge>
            {!o.paid && !["cod", "transfer", null].includes(o.method) && (
              <Button size="small" variant="secondary" onClick={() => act(o, "check")}>{t.check}</Button>
            )}
            {!o.paid && (
              <Button size="small" onClick={() => act(o, "paid")}>{t.received}</Button>
            )}
            {o.paid && !o.refunded && (
              <Button size="small" variant="danger" onClick={() => act(o, "refund")}>{t.refund}</Button>
            )}
          </div>
        </div>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Paiements / Payments" })

export default PaymentsPage
