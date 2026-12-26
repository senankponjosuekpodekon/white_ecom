import crypto from "crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"
import { GATEWAYS, type GatewayId, type PaymentRequest } from "./gateways"
import { backendUrl } from "./invite"
import { findClientById, listAllClients } from "./mark-paid"
import { platformCurrency, platformGateways, platformKeys, platformSandbox } from "./platform-payments"
import { saveShopAccount, shopAccount } from "./shop-payments"
import { signThemeToken } from "./theme-token"

// The monthly subscription: a free trial from delivery, a reminder before each
// due date, suspension after a grace period and reactivation on payment.

const DAY = 24 * 3600 * 1000
const PERIOD_DAYS = 30
const NOTICE_DAYS = 7

export const subscriptionFee = () => Math.max(0, Number(process.env.SUBSCRIPTION_FEE) || 0)
const days = (name: string, fallback: number) => {
  const value = Number(process.env[name])
  return Number.isFinite(value) && process.env[name] ? value : fallback
}

export type Billing = {
  paidUntil?: string
  /** The due date already reminded, to remind once. */
  reminded?: string
  /** Set when this module suspended the store: only then does it reactivate. */
  suspended?: boolean
  attempts?: { gateway: GatewayId; reference: string; ref?: string; amount?: number; currency?: string }[]
  setup?: { gateway: GatewayId; reference: string; ref: string; amount?: number; currency?: string }[]
  payments?: { at: string; amount: number; currency: string; method: string; reference: string }[]
}

export const billingOf = async (container: MedusaContainer, clientId: string) =>
  ((await shopAccount(container, clientId))?.billing ?? {}) as Billing

const save = (container: MedusaContainer, clientId: string, billing: Billing) =>
  saveShopAccount(container, clientId, { billing: billing as Record<string, unknown> })

/** Serializes every mutation of the billing object owned by one store. */
export async function updateBilling(
  container: MedusaContainer,
  clientId: string,
  update: (billing: Billing) => Billing | Promise<Billing>
): Promise<Billing> {
  const locking = container.resolve(Modules.LOCKING) as any
  return locking.execute(`shop-billing:${clientId}`, async () => {
    const current = await billingOf(container, clientId)
    const next = await update(current)
    if (next !== current) await save(container, clientId, next)
    return next
  })
}

export const billingUrl = (clientId: string, locale: string) =>
  `${backendUrl()}/billing?token=${signThemeToken({ kind: "billing", owner: clientId }, 45 * 24 * 3600)}&lang=${locale}`

async function setStatus(container: MedusaContainer, id: string, status: "active" | "suspended") {
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  await service.updateClients({ id, status })
}

async function email(
  container: MedusaContainer,
  client: ClientRecord,
  template: "subscription-due" | "subscription-suspended" | "payment-receipt",
  data: Record<string, unknown>
) {
  const locale = (client.config as { defaultLanguage?: string })?.defaultLanguage ?? "en"
  try {
    const notifications = container.resolve(Modules.NOTIFICATION) as any
    await notifications.createNotifications({
      to: client.contact_email,
      channel: "email",
      template,
      data: { ...data, locale, store: client.name, link: billingUrl(client.id, locale) },
    })
  } catch (error) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[billing] ${template} not sent: ${(error as Error).message}`)
  }
}

/** Adds one paid month. A reference counts once. */
export async function extendSubscription(
  container: MedusaContainer,
  clientId: string,
  method: string,
  reference: string,
  amount = subscriptionFee(),
  currency = platformCurrency()
): Promise<boolean> {
  const locking = container.resolve(Modules.LOCKING) as any
  return locking.execute(`shop-billing:${clientId}`, async () => {
    const client = await findClientById(container, clientId)
    if (!client || client.status === "rejected") return false
    const billing = await billingOf(container, clientId)
    if (billing.payments?.some((p) => p.method === method && p.reference === reference)) return true
    const from = Math.max(Date.now(), Date.parse(billing.paidUntil ?? "") || 0)
    const now = new Date().toISOString()
    await save(container, clientId, {
      ...billing,
      paidUntil: new Date(from + PERIOD_DAYS * DAY).toISOString(),
      suspended: false,
      attempts: (billing.attempts ?? []).filter((a) => a.reference !== reference),
      payments: [
        ...(billing.payments ?? []),
        { at: now, amount, currency, method, reference },
      ],
    })
    if (billing.suspended && client.status === "suspended") {
      await setStatus(container, clientId, "active")
    }
    await email(container, client, "payment-receipt", {
      receipt: `S-${now.slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      amount,
      currency,
      method,
      date: now,
      issuer: process.env.PLATFORM_LEGAL_DETAILS ?? "",
    })
    return true
  })
}

export function billingRequest(
  client: ClientRecord,
  reference: string,
  token: string,
  locale: string,
  amount = subscriptionFee(),
  currency = platformCurrency()
): PaymentRequest {
  const page = `${backendUrl()}/billing`
  return {
    amount,
    currency,
    reference,
    description: `${client.name} - 1 month`,
    email: client.contact_email ?? "",
    returnUrl: `${page}/return?token=${token}&lang=${locale}`,
    cancelUrl: `${page}?token=${token}&lang=${locale}`,
  }
}

export async function startSubscriptionPayment(
  container: MedusaContainer,
  client: ClientRecord,
  id: GatewayId,
  token: string,
  locale: string
): Promise<{ reference: string; url?: string }> {
  if (!subscriptionFee() || !platformGateways().includes(id) || !GATEWAYS[id].create) throw new Error("Unavailable payment method")
  const reference = `sub-${client.id}-${crypto.randomBytes(4).toString("hex")}`
  const gateway = GATEWAYS[id]
  const created = await gateway.create?.(
    platformKeys(id),
    billingRequest(client, reference, token, locale),
    platformSandbox(id)
  )
  await updateBilling(container, client.id, (billing) => ({
    ...billing,
    attempts: [
      ...(billing.attempts ?? []).slice(-9),
      { gateway: id, reference, ref: created?.ref, amount: subscriptionFee(), currency: platformCurrency() },
    ],
  }))
  return { reference, url: created?.url }
}

export async function settleSubscription(
  container: MedusaContainer,
  clientId: string,
  widgetRef?: string
): Promise<boolean> {
  const client = await findClientById(container, clientId)
  if (!client) return false
  const billing = await billingOf(container, clientId)
  let paid = false
  for (const attempt of billing.attempts ?? []) {
    const gateway = GATEWAYS[attempt.gateway]
    const ref = gateway.create ? attempt.ref : widgetRef
    if (!ref) continue
    const receipt = await gateway
      .check(
        platformKeys(attempt.gateway),
        ref,
        billingRequest(
          client,
          attempt.reference,
          "",
          "en",
          attempt.amount ?? subscriptionFee(),
          attempt.currency ?? platformCurrency()
        ),
        platformSandbox(attempt.gateway)
      )
      .catch(() => null)
    if (receipt) {
      paid = await extendSubscription(
        container,
        clientId,
        attempt.gateway,
        attempt.reference,
        attempt.amount ?? subscriptionFee(),
        attempt.currency ?? platformCurrency()
      )
    }
  }
  return paid
}

/** The daily round: collect late confirmations, remind, suspend. */
export async function runBilling(container: MedusaContainer, now = Date.now()) {
  if (!subscriptionFee()) return
  for (const client of await listAllClients(container)) {
    if (!["active", "suspended"].includes(client.status)) continue
    if (client.slug === process.env.CLIENT_NAME) continue
    let billing = await billingOf(container, client.id)
    if (billing.attempts?.some((a) => a.ref)) {
      await settleSubscription(container, client.id)
      billing = await billingOf(container, client.id)
    }
    if (!billing.paidUntil) {
      if (client.status === "active") {
        const trial = days("SUBSCRIPTION_TRIAL_DAYS", 30)
        billing = await updateBilling(container, client.id, (current) =>
          current.paidUntil
            ? current
            : { ...current, paidUntil: new Date(now + trial * DAY).toISOString() }
        )
      }
      continue
    }
    const due = Date.parse(billing.paidUntil)
    if (client.status !== "active") continue
    if (now > due + days("SUBSCRIPTION_GRACE_DAYS", 7) * DAY) {
      let suspend = false
      await updateBilling(container, client.id, (current) => {
        const currentDue = Date.parse(current.paidUntil ?? "")
        suspend =
          Number.isFinite(currentDue) &&
          now > currentDue + days("SUBSCRIPTION_GRACE_DAYS", 7) * DAY
        return suspend ? { ...current, suspended: true } : current
      })
      if (suspend) {
        await setStatus(container, client.id, "suspended")
        await email(container, client, "subscription-suspended", {})
      }
    } else if (now > due - NOTICE_DAYS * DAY && billing.reminded !== billing.paidUntil) {
      let remind = false
      await updateBilling(container, client.id, (current) => {
        remind =
          current.paidUntil === billing.paidUntil && current.reminded !== current.paidUntil
        return remind ? { ...current, reminded: current.paidUntil } : current
      })
      if (remind) {
        await email(container, client, "subscription-due", {
          date: billing.paidUntil,
          amount: subscriptionFee(),
          currency: platformCurrency(),
        })
      }
    }
  }
}
