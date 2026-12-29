// Buyer accounts belong to one store. The same e-mail can open an account in
// several stores: each has its own password and its own customer record, and
// none of them can tell that the others exist.
import type { MedusaRequest } from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"

const MARK = "##"

export const scopedIdentifier = (email: string, shopId: string) =>
  `${unscopedIdentifier(email)}${MARK}${shopId}`

export const unscopedIdentifier = (identifier: string) => identifier.split(MARK)[0]

/** The store whose publishable key the request carries, and no other guess. */
export async function keyClient(req: MedusaRequest): Promise<ClientRecord | null> {
  const header = req.headers["x-publishable-api-key"]
  const key = Array.isArray(header) ? header[0] : header
  if (!key) return null
  const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
  const [client] = await service.listClients({ publishable_key: key }, {})
  return (client as unknown as ClientRecord) ?? null
}

export async function identityExists(container: MedusaContainer, identifier: string) {
  const auth = container.resolve(Modules.AUTH) as any
  const found = await auth.listProviderIdentities(
    { entity_id: identifier, provider: "emailpass" },
    { take: 1 }
  )
  return found.length > 0
}

/**
 * The identifier to sign in or reset a password with. Accounts opened before
 * stores were separated keep working until the buyer opens one in the store.
 */
export async function signInIdentifier(container: MedusaContainer, email: string, shopId: string) {
  const scoped = scopedIdentifier(email, shopId)
  if (await identityExists(container, scoped)) return scoped
  const shared = unscopedIdentifier(email)
  return (await identityExists(container, shared)) ? shared : scoped
}

export const shopOfCustomer = (customer?: { metadata?: Record<string, unknown> | null } | null) =>
  typeof customer?.metadata?.shop_id === "string" ? customer.metadata.shop_id : null

/** The store's registered account for an e-mail, if the buyer opened one. */
export async function shopAccountOf(container: MedusaContainer, email: string, shopId: string) {
  const customers = container.resolve(Modules.CUSTOMER) as any
  const found = await customers.listCustomers({ email, has_account: true }, { take: null })
  return (
    (found as any[]).find((c) => shopOfCustomer(c) === shopId) ??
    (found as any[]).find((c) => !shopOfCustomer(c))
  )
}

/**
 * Checkout picks a customer by e-mail alone, and an e-mail proves nothing: an
 * order joins an account only when its buyer was signed in to it on the cart.
 * Otherwise it stays on a guest record.
 */
export async function claimOrderCustomer(container: MedusaContainer, orderId: string) {
  const orders = container.resolve(Modules.ORDER) as any
  const order = await orders.retrieveOrder(orderId, {
    select: ["id", "email", "customer_id", "sales_channel_id", "metadata"],
  })
  if (!order?.email || !order.sales_channel_id) return
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const [client] = await service.listClients({ sales_channel_id: order.sales_channel_id }, {})
  if (!client) return

  const customers = container.resolve(Modules.CUSTOMER) as any
  const buyer = typeof order.metadata?.buyer === "string" ? order.metadata.buyer : null
  if (buyer) {
    const [account] = await customers.listCustomers({ id: buyer }, { take: 1 })
    const shop = shopOfCustomer(account)
    if (account?.has_account && (!shop || shop === client.id)) {
      if (account.id !== order.customer_id) {
        await orders.updateOrders(order.id, { customer_id: account.id })
      }
      return
    }
  }
  const [current] = order.customer_id
    ? await customers.listCustomers({ id: order.customer_id }, { take: 1 })
    : []
  if (current && !current.has_account) return
  const [guest] = await customers.listCustomers(
    { email: order.email, has_account: false },
    { take: 1 }
  )
  const holder = guest ?? (await customers.createCustomers({ email: order.email }))
  await orders.updateOrders(order.id, { customer_id: holder.id })
}
