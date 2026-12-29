import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "../utils/client-resolver"
import { hostName, shopUrl } from "../utils/tenancy"
import { backendUrl } from "../utils/invite"
import { unscopedIdentifier } from "../utils/buyer-accounts"

async function storeSite(container: MedusaContainer, site?: string) {
  if (!site) return undefined
  try {
    const url = new URL(site)
    const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
    const clients = (await service.listClients(
      { status: "active" },
      { take: null }
    )) as unknown as ClientRecord[]
    // Only canonical, platform-controlled storefronts can receive a reset
    // token: applicant-supplied custom domains are not proof of control.
    const trusted = clients.some((c) => {
      const wanted = hostName(url.host)
      try {
        if (c.storefront_url && hostName(new URL(c.storefront_url).host) === wanted) return true
        const generated = shopUrl(c.slug)
        if (generated && hostName(new URL(generated).host) === wanted) return true
      } catch {
        return false
      }
      return false
    })
    return trusted ? url.origin : undefined
  } catch {
    return undefined
  }
}

export default async function passwordResetHandler({
  event: { data },
  container,
}: SubscriberArgs<{
  entity_id?: string
  actor_type?: string
  token?: string
  metadata?: { locale?: string; site?: string }
}>) {
  if (!data.entity_id || !data.token) {
    return
  }

  // Merchants and platform admins reset from the admin dashboard.
  if (data.actor_type === "user") {
    const notifications = container.resolve(Modules.NOTIFICATION) as any
    await notifications.createNotifications({
      to: data.entity_id,
      channel: "email",
      template: "admin-password-reset",
      data: {
        locale: process.env.DEFAULT_LANGUAGE ?? "fr",
        reset_url: `${backendUrl()}/app/reset-password?token=${encodeURIComponent(data.token)}`,
      },
    })
    return
  }
  if (data.actor_type !== "customer") {
    return
  }

  // The identifier names the store the account belongs to.
  const email = unscopedIdentifier(data.entity_id)

  // The link returns to the store the buyer was on, only if it is one of ours.
  const site = await storeSite(container as any, data.metadata?.site)
  const siteUrl = (site ?? process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "")
  const asked = data.metadata?.locale
  const locale = asked && /^(fr|en|de|es|pt)$/.test(asked) ? asked : (process.env.DEFAULT_LANGUAGE ?? "fr")
  const resetUrl = `${siteUrl}/${locale}/reset-password?token=${encodeURIComponent(
    data.token
  )}&email=${encodeURIComponent(email)}`

  const notificationModule = container.resolve(Modules.NOTIFICATION) as {
    createNotifications: (input: {
      to: string
      channel: string
      template: string
      data: Record<string, unknown>
    }) => Promise<unknown>
  }

  await notificationModule.createNotifications({
    to: email,
    channel: "email",
    template: "password-reset",
    data: { email, reset_url: resetUrl, locale },
  })
}

export const config: SubscriberConfig = {
  event: "auth.password_reset",
}
