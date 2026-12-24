import type { MedusaContainer } from "@medusajs/framework/types"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "../utils/client-resolver"
import { autoDelivery, deliverStore, needsDelivery } from "../utils/deliver-store"

export default async function retryDeliveries(container: MedusaContainer) {
  if (!autoDelivery()) return
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const clients = (await service.listClients({}, { take: null })) as unknown as ClientRecord[]
  for (const client of clients.filter(needsDelivery)) {
    await deliverStore(container, client.id)
  }
}

export const config = { name: "retry-deliveries", schedule: "*/5 * * * *" }
