import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import { generateClientContentWorkflow } from "../workflows/generate-client-content"
import { provisionClientWorkflow } from "../workflows/provision-client"
import type { ClientRecord } from "./client-resolver"
import { inviteMerchant } from "./invite"
import { setupFee } from "./payments"

export const MAX_ATTEMPTS = 3

export const autoDelivery = () => process.env.AUTO_DELIVERY === "true"

type Delivery = {
  confirmedAt?: string
  attempts?: number
  accessSentAt?: string
  paidAt?: string
  paymentMethod?: string
  reference?: string
  fedapay?: string[]
  fedapayAttempts?: { id: string; amount: number; currency: string }[]
  receipt?: string
  amount?: number
  currency?: string
  refundedAt?: string
  waivedAt?: string
}

export const deliveryState = (client: ClientRecord) =>
  ((client.config ?? {}) as { delivery?: Delivery }).delivery ?? {}

/** A confirmed request that still lacks its store or its access email. */
export function needsDelivery(client: ClientRecord): boolean {
  const state = deliveryState(client)
  if (!state.confirmedAt || (state.attempts ?? 0) >= MAX_ATTEMPTS) return false
  if (["rejected", "suspended"].includes(client.status) || state.refundedAt) return false
  if (setupFee() > 0 && !state.paidAt && !state.waivedAt) return false
  return client.status !== "active" || !state.accessSentAt
}

export async function updateDelivery(
  container: MedusaContainer,
  clientId: string,
  patch: Delivery
) {
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const [client] = (await service.listClients({ id: clientId }, {})) as unknown as ClientRecord[]
  await service.updateClients({
    id: clientId,
    config: {
      ...((client.config ?? {}) as Record<string, unknown>),
      delivery: { ...deliveryState(client), ...patch },
    },
  })
}

/**
 * Creates the store and sends the merchant their access, with no operator. Safe
 * to call again: finished parts are skipped. Payment confirmation can call it
 * the same way once payments exist.
 */
export async function deliverStore(container: MedusaContainer, clientId: string) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const locking = container.resolve(Modules.LOCKING) as any

  await locking.execute(`deliver-store:${clientId}`, async () => {
    const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
    const load = async () =>
      ((await service.listClients({ id: clientId }, {})) as unknown as ClientRecord[])[0]
    let client = await load()
    if (!client || !needsDelivery(client)) return
    const attempts = (deliveryState(client).attempts ?? 0) + 1
    await updateDelivery(container, clientId, { attempts })

    try {
      if (client.status !== "active") {
        await provisionClientWorkflow(container).run({
          input: {
            slug: client.slug,
            name: client.name,
            contactEmail: client.contact_email ?? undefined,
            domains: client.domains ?? [],
          },
        })
        client = await load()
        // Richer texts when an AI provider is configured; never blocking.
        await generateClientContentWorkflow(container)
          .run({ input: { clientId } })
          .catch((error) => logger.warn(`[delivery] AI texts: ${error.message}`))
      }
      const invite = await inviteMerchant(container, client, client.contact_email!)
      if (!invite.invited) {
        throw new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          invite.error ?? "Merchant access could not be sent"
        )
      }
      await updateDelivery(container, clientId, { accessSentAt: new Date().toISOString() })
    } catch (error) {
      const message = (error as Error).message
      logger.error(`[delivery] ${client.slug} attempt ${attempts}: ${message}`)
      if (attempts >= MAX_ATTEMPTS) await alertOperator(container, client, message)
    }
  })
}

async function alertOperator(container: MedusaContainer, client: ClientRecord, reason: string) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL
  if (!to) return
  const notifications = container.resolve(Modules.NOTIFICATION) as any
  await notifications.createNotifications({
    to,
    channel: "email",
    template: "delivery-failed",
    data: { store: client.slug, reason },
  })
}
