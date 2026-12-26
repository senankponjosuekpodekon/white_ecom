import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"
import { deliveryState, updateDelivery } from "./deliver-store"
import { setupFee, verifyFedapay, verifyKkiapay, type PaymentProof } from "./payments"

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
  method: "fedapay" | "kkiapay" | "transfer",
  reference?: string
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
    await updateDelivery(container, clientId, {
      paidAt: now,
      confirmedAt: deliveryState(client).confirmedAt ?? now,
      paymentMethod: method,
      reference,
    })
    const events = container.resolve(Modules.EVENT_BUS) as any
    await events.emit({ name: "client.confirmed", data: { id: clientId } })
    return true
  })
}

const enough = (proof: PaymentProof | null) => !!proof && proof.amount >= setupFee()

/** Checks the FedaPay transactions opened for this store. */
export async function settleFedapay(container: MedusaContainer, client: ClientRecord) {
  for (const id of deliveryState(client).fedapay ?? []) {
    if (enough(await verifyFedapay(id))) {
      return markPaid(container, client.id, "fedapay", id)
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
  if (!enough(proof) || proof!.binding !== clientId) return false
  return markPaid(container, clientId, "kkiapay", transactionId)
}
