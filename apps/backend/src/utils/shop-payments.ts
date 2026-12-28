import type { MedusaContainer } from "@medusajs/framework/types"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"
import { configured, GATEWAYS, type GatewayId, type Keys, takes } from "./gateways"
import { open, seal } from "./secret-box"

/** How a buyer can pay one store. */
export type MethodId = GatewayId | "cod" | "transfer"

export type PaymentSettings = {
  /** Cash on delivery. */
  cod?: boolean
  /** Bank transfer, mobile money number…: whatever the buyer must be told. */
  transfer?: boolean
  instructions?: string
  online?: Partial<Record<GatewayId, { enabled: boolean; sandbox: boolean }>>
}

export type ShopKeys = Partial<Record<GatewayId, Keys>>

export type ShopAccountRecord = {
  id: string
  client_id: string
  payments: PaymentSettings | null
  secrets: string | null
  billing: Record<string, unknown> | null
}

const service = (container: MedusaContainer) =>
  container.resolve<ClientModuleService>(CLIENT_MODULE)

export async function shopAccount(
  container: MedusaContainer,
  clientId: string
): Promise<ShopAccountRecord | undefined> {
  const [account] = await service(container).listShopAccounts({ client_id: clientId }, {})
  return account as unknown as ShopAccountRecord | undefined
}

export async function saveShopAccount(
  container: MedusaContainer,
  clientId: string,
  data: Partial<Pick<ShopAccountRecord, "payments" | "secrets" | "billing">>
) {
  const account = await shopAccount(container, clientId)
  if (account) {
    await service(container).updateShopAccounts({ id: account.id, ...data } as any)
  } else {
    await service(container).createShopAccounts({ client_id: clientId, ...data } as any)
  }
}

export async function clientOfChannel(
  container: MedusaContainer,
  salesChannelId: string | null | undefined
): Promise<ClientRecord | undefined> {
  if (!salesChannelId) return undefined
  const [client] = await service(container).listClients({ sales_channel_id: salesChannelId }, {})
  return client as unknown as ClientRecord | undefined
}

/** A store that never chose keeps the platform's "pay later" default. */
export async function paymentSettings(
  container: MedusaContainer,
  clientId: string
): Promise<{ settings: PaymentSettings; keys: ShopKeys }> {
  const account = await shopAccount(container, clientId)
  return {
    settings: account?.payments ?? { cod: process.env.MANUAL_PAYMENT_ENABLED === "true" },
    keys: open<ShopKeys>(account?.secrets) ?? {},
  }
}

export async function paymentMethods(
  container: MedusaContainer,
  clientId: string,
  currency: string
): Promise<MethodId[]> {
  const { settings, keys } = await paymentSettings(container, clientId)
  const online = (Object.keys(GATEWAYS) as GatewayId[]).filter(
    (id) =>
      settings.online?.[id]?.enabled &&
      configured(GATEWAYS[id], keys[id]) &&
      takes(GATEWAYS[id], currency)
  )
  return [
    ...online,
    ...(settings.transfer ? (["transfer"] as const) : []),
    ...(settings.cod ? (["cod"] as const) : []),
  ]
}

/** Blank secret fields keep what is stored: secrets are never sent back. */
export async function savePaymentSettings(
  container: MedusaContainer,
  clientId: string,
  settings: PaymentSettings,
  submitted: ShopKeys
) {
  const { keys } = await paymentSettings(container, clientId)
  const merged: ShopKeys = { ...keys }
  for (const id of Object.keys(GATEWAYS) as GatewayId[]) {
    const given = Object.fromEntries(
      GATEWAYS[id].fields
        .map((f) => [f.name, submitted[id]?.[f.name]?.trim() ?? ""])
        .filter(([, value]) => value)
    )
    if (Object.keys(given).length) merged[id] = { ...merged[id], ...given }
  }
  await saveShopAccount(container, clientId, { payments: settings, secrets: seal(merged) })
}
