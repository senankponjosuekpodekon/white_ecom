import crypto from "crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { capturePaymentWorkflow, refundPaymentWorkflow } from "@medusajs/medusa/core-flows"
import { GATEWAYS, type GatewayId, type PaymentRequest } from "./gateways"
import { clientOfChannel, paymentMethods, paymentSettings, type MethodId } from "./shop-payments"
import { backendUrl } from "./invite"
import { signThemeToken } from "./theme-token"
import type { ClientRecord } from "./client-resolver"

export type Attempt = { method: GatewayId; reference: string; ref?: string }

export type OrderPayment = {
  method?: MethodId
  /** Online payments started and not yet settled, newest last. */
  attempts?: Attempt[]
  /** The provider's identifier of the money received, for refunds. */
  paid?: { method: MethodId; transaction?: string; at: string }
  /** Money already sent back by the provider and not yet written in the books. */
  sent?: { payment_id: string; amount: number; operation?: string } | null
}

export type PayableOrder = {
  id: string
  displayId?: number
  email: string
  currency: string
  total: number
  refunded: number
  captured: number
  payment: OrderPayment
  metadata: Record<string, unknown>
  status?: string
  paymentIds: { id: string; captured: number; refunded: number }[]
  client: ClientRecord
}

export async function payableOrder(
  container: MedusaContainer,
  orderId: string
): Promise<PayableOrder | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id", "display_id", "email", "currency_code", "total", "metadata", "sales_channel_id", "status",
      "payment_collections.payments.id",
      "payment_collections.payments.amount",
      "payment_collections.payments.captures.amount",
      "payment_collections.payments.refunds.amount",
    ],
    filters: { id: orderId },
  })
  const order = data[0]
  const client = await clientOfChannel(container, order?.sales_channel_id)
  if (!order || !client) return null
  const sum = (rows: any[] | undefined) =>
    (rows ?? []).reduce((total, row) => total + Number(row?.amount ?? 0), 0)
  const paymentIds = (order.payment_collections ?? [])
    .flatMap((c: any) => c?.payments ?? [])
    .filter(Boolean)
    .map((p: any) => ({ id: p.id, captured: sum(p.captures), refunded: sum(p.refunds) }))
  return {
    id: order.id,
    displayId: order.display_id,
    email: order.email,
    currency: order.currency_code,
    total: Number(order.total),
    captured: paymentIds.reduce((t: number, p: any) => t + p.captured, 0),
    refunded: paymentIds.reduce((t: number, p: any) => t + p.refunded, 0),
    payment: (order.metadata?.payment ?? {}) as OrderPayment,
    metadata: order.metadata ?? {},
    status: order.status,
    paymentIds,
    client,
  }
}

export const isPaid = (order: PayableOrder) => order.captured > 0 || !!order.payment.paid

/** Every write to an order's metadata goes through here, one at a time. */
export async function patchOrderMetadata(
  container: MedusaContainer,
  orderId: string,
  change: (metadata: Record<string, any>) => Record<string, unknown>
): Promise<Record<string, unknown>> {
  const locking = container.resolve(Modules.LOCKING) as any
  return locking.execute(
    `order-meta:${orderId}`,
    async () => {
      const orders = container.resolve(Modules.ORDER) as any
      const current = await orders.retrieveOrder(orderId, { select: ["id", "metadata"] })
      const metadata = { ...current.metadata, ...change(current.metadata ?? {}) }
      await orders.updateOrders(orderId, { metadata })
      return metadata
    },
    { timeout: 30 }
  )
}

export async function saveOrderPayment(
  container: MedusaContainer,
  order: PayableOrder,
  patch: Partial<OrderPayment>
) {
  order.metadata = await patchOrderMetadata(container, order.id, (metadata) => ({
    payment: { ...metadata.payment, ...patch },
  }))
  order.payment = order.metadata.payment as OrderPayment
}

/** Records the money as received. Safe to call twice. */
export async function markOrderPaid(
  container: MedusaContainer,
  orderId: string,
  method: MethodId,
  transaction?: string
): Promise<boolean> {
  const locking = container.resolve(Modules.LOCKING) as any
  return locking.execute(
    `order-pay:${orderId}`,
    async () => {
      const order = await payableOrder(container, orderId)
      if (!order) return false
      // The proof is stored first: a failed capture must not ask for money twice.
      if (!order.payment.paid) {
        await saveOrderPayment(container, order, {
          paid: { method, transaction, at: new Date().toISOString() },
        })
      }
      for (const payment of order.paymentIds.filter((p) => !p.captured)) {
        await capturePaymentWorkflow(container).run({ input: { payment_id: payment.id } })
      }
      return true
    },
    { timeout: 30 }
  )
}

/**
 * Returns the money of a paid order. Providers with a refund API are called;
 * otherwise the merchant confirms having sent it back.
 */
export async function refundOrder(
  container: MedusaContainer,
  orderId: string,
  manual: boolean,
  part?: number,
  operation?: string
): Promise<"done" | "not-paid" | "manual-required" | "amount"> {
  const locking = container.resolve(Modules.LOCKING) as any
  return locking.execute(
    `order-pay:${orderId}`,
    async () => {
      const order = await payableOrder(container, orderId)
      // A refund the provider already made is only written down, never resent.
      const pending = order?.payment.sent
      const payment = order?.paymentIds.find((p) =>
        pending ? p.id === pending.payment_id : p.captured > p.refunded
      )
      if (!order || !payment) return "not-paid"
      const left = payment.captured - payment.refunded
      const requested = part ?? left
      if (!pending && requested - left > 0.000001) return "amount"
      const amount = pending?.amount ?? requested
      const refundOperation = pending?.operation ?? operation ?? (part ? `return-${orderId}` : `full-${orderId}`)
      const idempotencyKey = `refund-${payment.id}-${refundOperation}`
      const paid = order.payment.paid
      const gateway = paid && paid.method in GATEWAYS ? GATEWAYS[paid.method as GatewayId] : undefined
      if (!manual && !pending) {
        if (!gateway?.refund || !paid?.transaction) return "manual-required"
        const { settings, keys } = await paymentSettings(container, order.client.id)
        const own = keys[gateway.id]
        if (!own) return "manual-required"
        // These providers only give a whole payment back.
        if (amount < payment.captured && (gateway.id === "kkiapay" || gateway.id === "fedapay")) {
          return "manual-required"
        }
        await gateway.refund(
          own,
          paid.transaction,
          amount,
          order.currency,
          !!settings.online?.[gateway.id]?.sandbox,
          idempotencyKey
        )
        await saveOrderPayment(container, order, {
          sent: { payment_id: payment.id, amount, operation: refundOperation },
        })
      }
      await refundPaymentWorkflow(container).run({
        input: { payment_id: payment.id, amount, idempotency_key: idempotencyKey },
      })
      if (order.payment.sent) await saveOrderPayment(container, order, { sent: null })
      return "done"
    },
    { timeout: 30 }
  )
}

export const orderToken = (orderId: string) =>
  signThemeToken({ kind: "order", owner: orderId }, 30 * 24 * 3600)

export const shopUrl = (client: ClientRecord) =>
  (client.storefront_url ?? (client.domains?.[0] ? `https://${client.domains[0]}` : "")).replace(/\/$/, "")

export const resultUrl = (order: PayableOrder, locale: string) =>
  `${shopUrl(order.client) || process.env.STOREFRONT_URL || "http://localhost:8080"}/${locale}/checkout/result?order_id=${order.id}`

export function paymentRequest(order: PayableOrder, reference: string, locale: string): PaymentRequest {
  const back = `${backendUrl()}/shop-pay/return?token=${orderToken(order.id)}&lang=${locale}`
  return {
    amount: order.total,
    currency: order.currency,
    reference,
    description: `${order.client.name} #${order.displayId ?? ""}`,
    email: order.email,
    returnUrl: back,
    cancelUrl: resultUrl(order, locale),
  }
}

/** Sends the buyer to the chosen provider, for this order's exact total. */
export async function startOrderPayment(
  container: MedusaContainer,
  order: PayableOrder,
  method: MethodId,
  locale: string
): Promise<{ url?: string }> {
  if (order.status === "canceled") throw new Error("Order is canceled")
  const offered = await paymentMethods(container, order.client.id, order.currency)
  if (!offered.includes(method) || isPaid(order)) throw new Error("Unavailable payment method")
  if (method === "cod" || method === "transfer") {
    await saveOrderPayment(container, order, { method })
    return {}
  }
  const gateway = GATEWAYS[method]
  const reference = `${order.id}-${crypto.randomBytes(4).toString("hex")}`
  const attempts = (order.payment.attempts ?? []).slice(-9)
  if (!gateway.create) {
    await saveOrderPayment(container, order, {
      method,
      attempts: [...attempts, { method, reference }],
    })
    return {
      url: `${backendUrl()}/shop-pay?token=${orderToken(order.id)}&lang=${locale}`,
    }
  }
  const { settings, keys } = await paymentSettings(container, order.client.id)
  const { ref, url } = await gateway.create(
    keys[method]!,
    paymentRequest(order, reference, locale),
    !!settings.online?.[method]?.sandbox
  )
  await saveOrderPayment(container, order, {
    method,
    attempts: [...attempts, { method, reference, ref }],
  })
  return { url }
}

/**
 * Asks the providers about the payments started for an order. `widgetRef` is
 * the transaction a payment widget reports.
 */
export async function settleOrder(
  container: MedusaContainer,
  orderId: string,
  widgetRef?: string
): Promise<boolean> {
  const order = await payableOrder(container, orderId)
  if (!order) return false
  if (isPaid(order)) return true
  const { settings, keys } = await paymentSettings(container, order.client.id)
  for (const attempt of [...(order.payment.attempts ?? [])].reverse()) {
    const gateway = GATEWAYS[attempt.method]
    const own = keys[attempt.method]
    const ref = gateway?.create ? attempt.ref : widgetRef
    if (!gateway || !own || !ref) continue
    const receipt = await gateway
      .check(
        own,
        ref,
        paymentRequest(order, attempt.reference, "en"),
        !!settings.online?.[attempt.method]?.sandbox
      )
      .catch((error: Error) => {
        container
          .resolve(ContainerRegistrationKeys.LOGGER)
          .warn(`[order-pay] ${attempt.method} ${orderId}: ${error.message}`)
        return null
      })
    if (receipt) return markOrderPaid(container, orderId, attempt.method, receipt.transaction)
  }
  return false
}
