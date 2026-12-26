import crypto from "crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import type { ClientRecord } from "./client-resolver"
import { GATEWAYS, type GatewayId, type PaymentRequest } from "./gateways"
import { backendUrl } from "./invite"
import { updateBilling } from "./billing"
import { markPaid } from "./mark-paid"
import { setupFee } from "./payments"
import { platformCurrency, platformGateways, platformKeys, platformSandbox } from "./platform-payments"
import { shopAccount } from "./shop-payments"

// The setup fee through the providers used outside West Africa. FedaPay and
// KKiaPay have their own routes under /pay.

export const ONLINE_SETUP: GatewayId[] = ["stripe", "paypal", "paystack"]

type Attempt = { gateway: GatewayId; reference: string; ref: string; amount?: number; currency?: string }

const request = (
  client: ClientRecord,
  reference: string,
  token: string,
  locale: string,
  amount = setupFee(),
  currency = platformCurrency()
): PaymentRequest => ({
  amount,
  currency,
  reference,
  description: `${client.name} - setup`,
  email: client.contact_email ?? "",
  returnUrl: `${backendUrl()}/pay/online?token=${token}&lang=${locale}`,
  cancelUrl: `${backendUrl()}/pay?token=${token}&lang=${locale}`,
})

async function attempts(container: MedusaContainer, clientId: string) {
  const billing = (await shopAccount(container, clientId))?.billing ?? {}
  return { billing, list: (billing.setup ?? []) as Attempt[] }
}

export async function startSetupPayment(
  container: MedusaContainer,
  client: ClientRecord,
  id: GatewayId,
  token: string,
  locale: string
): Promise<string> {
  if (!ONLINE_SETUP.includes(id) || !platformGateways().includes(id)) {
    throw new Error("Unavailable payment method")
  }
  const reference = `setup-${client.id}-${crypto.randomBytes(4).toString("hex")}`
  const { ref, url } = await GATEWAYS[id].create!(
    platformKeys(id),
    request(client, reference, token, locale),
    platformSandbox(id)
  )
  await updateBilling(container, client.id, (billing) => ({
    ...billing,
    setup: [
      ...(billing.setup ?? []).slice(-9),
      { gateway: id, reference, ref, amount: setupFee(), currency: platformCurrency() },
    ],
  }))
  return url
}

export async function settleSetup(container: MedusaContainer, client: ClientRecord) {
  const { list } = await attempts(container, client.id)
  for (const attempt of list) {
    const receipt = await GATEWAYS[attempt.gateway]
      .check(
        platformKeys(attempt.gateway),
        attempt.ref,
        request(
          client,
          attempt.reference,
          "",
          "en",
          attempt.amount ?? setupFee(),
          attempt.currency ?? platformCurrency()
        ),
        platformSandbox(attempt.gateway)
      )
      .catch(() => null)
    if (receipt) {
      return markPaid(
        container,
        client.id,
        attempt.gateway as "stripe" | "paypal" | "paystack",
        attempt.reference,
        attempt.amount ?? setupFee(),
        attempt.currency ?? platformCurrency()
      )
    }
  }
  return false
}
