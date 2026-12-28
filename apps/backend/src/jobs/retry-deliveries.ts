import type { MedusaContainer } from "@medusajs/framework/types"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "../utils/client-resolver"
import { autoDelivery, deliverStore, deliveryState, needsDelivery } from "../utils/deliver-store"
import { settleFedapay } from "../utils/mark-paid"
import { setupFee } from "../utils/payments"
import { settleSetup } from "../utils/setup-online"

export default async function retryDeliveries(container: MedusaContainer) {
  if (!autoDelivery()) return
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const clients = (await service.listClients({}, { take: null })) as unknown as ClientRecord[]
  // Payments whose webhook or return page never reached the server.
  const unpaid = clients.filter((c) => {
    const state = deliveryState(c)
    return setupFee() > 0 && !state.paidAt && state.fedapay?.length
  })
  for (const client of unpaid) {
    await settleFedapay(container, client).catch(() => false)
  }
  for (const client of clients.filter((c) => setupFee() > 0 && !deliveryState(c).paidAt)) {
    await settleSetup(container, client).catch(() => false)
  }
  for (const client of clients.filter(needsDelivery)) {
    await deliverStore(container, client.id)
  }
}

export const config = { name: "retry-deliveries", schedule: "*/5 * * * *" }
