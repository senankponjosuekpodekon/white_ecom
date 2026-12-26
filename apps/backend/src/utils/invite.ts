import crypto from "crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createUserAccountWorkflow } from "@medusajs/medusa/core-flows"
import type { ClientRecord } from "./client-resolver"
import { signThemeToken } from "./theme-token"

const INVITE_HOURS = 72

const configuredUrl = (value?: string) => value?.trim() || undefined

export const backendUrl = () =>
  (configuredUrl(process.env.PLATFORM_BACKEND_URL) ??
    configuredUrl(process.env.MEDUSA_BACKEND_URL) ??
    "http://localhost:9000").replace(/\/$/, "")

/** Emails a link letting the merchant choose their own password. */
export async function sendMerchantAccess(
  container: MedusaContainer,
  client: ClientRecord,
  user: { id: string; email: string; metadata?: Record<string, unknown> | null }
): Promise<string> {
  if (!process.env.RESEND_API_KEY) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "RESEND_API_KEY is required to send merchant access"
    )
  }
  const nonce = crypto.randomBytes(12).toString("hex")
  const users = container.resolve(Modules.USER) as any
  await users.updateUsers({
    id: user.id,
    metadata: { ...(user.metadata ?? {}), activation: nonce },
  })
  const token = signThemeToken(
    { kind: "invite", owner: user.id, nonce },
    INVITE_HOURS * 3600
  )
  const link = `${backendUrl()}/activate?token=${token}`
  const notifications = container.resolve(Modules.NOTIFICATION) as any
  await notifications.createNotifications({
    to: user.email,
    channel: "email",
    template: "merchant-access",
    data: {
      locale: (client.config as { defaultLanguage?: string })?.defaultLanguage,
      store: client.name,
      link,
      admin_url: `${backendUrl()}/app`,
      shop_url: client.storefront_url ?? client.domains?.[0] ?? "",
      hours: INVITE_HOURS,
    },
  })
  return link
}

/** Creates the store's merchant account, with no password anyone knows. */
export async function inviteMerchant(
  container: MedusaContainer,
  client: ClientRecord,
  email: string
): Promise<{ email: string; invited: boolean; error?: string }> {
  const users = container.resolve(Modules.USER) as any
  const [existing] = await users.listUsers({ email })
  if (existing) {
    if (existing.metadata?.client_id !== client.id) {
      return { email, invited: false, error: "This email already has another account" }
    }
    await sendMerchantAccess(container, client, existing)
    return { email, invited: true }
  }

  const auth = container.resolve(Modules.AUTH) as any
  const registration = await auth.register("emailpass", {
    body: { email, password: crypto.randomBytes(32).toString("hex") },
    authScope: "user",
  })
  if (!registration.success || !registration.authIdentity) {
    return { email, invited: false, error: registration.error ?? "Could not register" }
  }
  const { result: user } = await createUserAccountWorkflow(container).run({
    input: {
      authIdentityId: registration.authIdentity.id,
      userData: { email, metadata: { client_id: client.id } },
    },
  })
  await sendMerchantAccess(container, client, user as any)
  return { email, invited: true }
}
