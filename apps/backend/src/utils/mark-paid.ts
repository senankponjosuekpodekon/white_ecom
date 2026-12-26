import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"
import { deliveryState, updateDelivery } from "./deliver-store"
import { platformCurrency } from "./platform-payments"
import { refundKkiapay, setupFee, verifyFedapay, verifyKkiapay, type PaymentProof } from "./payments"

export async function findClientById(container: MedusaContainer, id: string) {
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const [client] = (await service.listClients({ id }, {})) as unknown as ClientRecord[]
  return client
}

export async function listAllClients(container: MedusaContainer) {
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  return (await service.listClients({}, { take: null })) as unknown as ClientRecord[]
}

/** Records the payment once, then starts the delivery. */
export async function markPaid(
  container: MedusaContainer,
  clientId: string,
  method: "fedapay" | "kkiapay" | "transfer" | "stripe" | "paypal" | "paystack",
  reference?: string,
  amount = setupFee(),
  currency = platformCurrency()
): Promise<boolean> {
  const locking = container.resolve(Modules.LOCKING) as any
  // One lock for all payments: a transaction can pay for one store only.
  return locking.execute("setup-fee-payment", async () => {
    const clients = await listAllClients(container)
    const client = clients.find((c) => c.id === clientId)
    if (!client || client.status === "rejected") return false
    if (deliveryState(client).paidAt) return true
    const used = reference
      ? clients.some((c) => {
          const state = deliveryState(c)
          return state.paymentMethod === method && state.reference === reference
        })
      : false
    if (used) return false
    const now = new Date().toISOString()
    const receipt = `R-${now.slice(0, 10).replace(/-/g, "")}-${clientId.slice(-6).toUpperCase()}`
    await updateDelivery(container, clientId, {
      receipt,
      amount,
      currency,
      paidAt: now,
      confirmedAt: deliveryState(client).confirmedAt ?? now,
      paymentMethod: method,
      reference,
    })
    await sendReceipt(container, client, "payment-receipt", {
      receipt,
      amount,
      currency,
      method,
      date: now,
    })
    const events = container.resolve(Modules.EVENT_BUS) as any
    await events.emit({ name: "client.confirmed", data: { id: clientId } })
    return true
  })
}

const enough = (proof: PaymentProof | null, expected = setupFee()) =>
  !!proof && proof.amount >= expected


/** Checks the FedaPay transactions opened for this store. */
export async function settleFedapay(container: MedusaContainer, client: ClientRecord) {
  const state = deliveryState(client)
  const quotes = new Map((state.fedapayAttempts ?? []).map((attempt) => [attempt.id, attempt]))
  for (const id of state.fedapay ?? []) {
    const quote = quotes.get(id)
    if (enough(await verifyFedapay(id), quote?.amount ?? setupFee())) {
      return markPaid(
        container,
        client.id,
        "fedapay",
        id,
        quote?.amount ?? setupFee(),
        quote?.currency ?? "xof"
      )
    }
  }
  return false
}

/**
 * A KKiaPay transaction is opened in the browser: it counts only when the
 * provider says which store it was made for.
 */
export async function settleKkiapay(
  container: MedusaContainer,
  clientId: string,
  transactionId: string
) {
  const proof = await verifyKkiapay(transactionId)
  if (!enough(proof) || proof!.binding !== clientId) {
    if (proof) {
      container
        .resolve(ContainerRegistrationKeys.LOGGER)
        .warn(`[payment] kkiapay ${transactionId} not matched; fields: ${proof.fields?.join(", ")}`)
    }
    return false
  }
  return markPaid(container, clientId, "kkiapay", transactionId)
}

async function sendReceipt(
  container: MedusaContainer,
  client: ClientRecord,
  template: "payment-receipt" | "payment-refunded",
  details: { receipt?: string; amount?: number; currency?: string; method?: string; date: string }
) {
  const config = (client.config ?? {}) as { defaultLanguage?: string }
  try {
    const notifications = container.resolve(Modules.NOTIFICATION) as any
    await notifications.createNotifications({
      to: client.contact_email,
      channel: "email",
      template,
      data: {
        ...details,
        locale: config.defaultLanguage,
        store: client.name,
        issuer: process.env.PLATFORM_LEGAL_DETAILS ?? "",
      },
    })
  } catch (error) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[payment] ${template} not sent: ${(error as Error).message}`)
  }
}

export type RefundResult = "done" | "not-paid" | "manual-required"

/**
 * KKiaPay is refunded through its API. FedaPay and transfers are refunded from
 * their own dashboard or bank, then recorded here.
 */
export async function refundSetupFee(
  container: MedusaContainer,
  clientId: string,
  manual: boolean
): Promise<RefundResult> {
  const locking = container.resolve(Modules.LOCKING) as any
  return locking.execute("setup-fee-payment", async () => {
    const client = await findClientById(container, clientId)
    const state = client ? deliveryState(client) : undefined
    if (!client || !state?.paidAt || state.refundedAt) return "not-paid"
    if (!manual) {
      if (state.paymentMethod !== "kkiapay" || !state.reference) return "manual-required"
      await refundKkiapay(state.reference)
    }
    const now = new Date().toISOString()
    await updateDelivery(container, clientId, { refundedAt: now })
    await sendReceipt(container, client, "payment-refunded", {
      receipt: state.receipt,
      amount: state.amount,
      currency: platformCurrency(),
      method: state.paymentMethod,
      date: now,
    })
    return "done"
  })
}
