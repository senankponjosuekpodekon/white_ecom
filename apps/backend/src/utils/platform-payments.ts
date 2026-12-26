// The platform's own accounts, for what merchants owe it: setup fee and
// subscription, in one currency of the operator's choice.
import { configured, GATEWAYS, takes, type GatewayId, type Keys } from "./gateways"
import { kkiapaySandbox } from "./payments"

export const platformCurrency = () => (process.env.PLATFORM_CURRENCY || "xof").toLowerCase()

export const platformAmount = (amount: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: platformCurrency().toUpperCase(),
  }).format(amount)

export function platformKeys(id: GatewayId): Keys {
  const env = process.env
  const all: Record<GatewayId, Keys> = {
    stripe: { secret_key: env.PLATFORM_STRIPE_SECRET_KEY ?? "" },
    paypal: {
      client_id: env.PLATFORM_PAYPAL_CLIENT_ID ?? "",
      client_secret: env.PLATFORM_PAYPAL_CLIENT_SECRET ?? "",
    },
    paystack: { secret_key: env.PLATFORM_PAYSTACK_SECRET_KEY ?? "" },
    fedapay: { secret_key: env.FEDAPAY_SECRET_KEY ?? "" },
    kkiapay: {
      public_key: env.KKIAPAY_PUBLIC_KEY ?? "",
      private_key: env.KKIAPAY_PRIVATE_KEY ?? "",
      secret: env.KKIAPAY_SECRET ?? "",
    },
  }
  return all[id]
}

export const platformSandbox = (id: GatewayId) =>
  id === "kkiapay" ? kkiapaySandbox() : process.env[`${id.toUpperCase()}_SANDBOX`] === "true"

export const platformGateways = () =>
  (Object.keys(GATEWAYS) as GatewayId[]).filter(
    (id) => configured(GATEWAYS[id], platformKeys(id)) && takes(GATEWAYS[id], platformCurrency())
  )
