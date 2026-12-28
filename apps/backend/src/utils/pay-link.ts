import type { MedusaRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { ClientRecord } from "./client-resolver"
import { backendUrl } from "./invite"
import { signThemeToken } from "./theme-token"

export const payToken = (clientId: string) =>
  signThemeToken({ kind: "pay", owner: clientId }, 7 * 24 * 3600)

export const payUrl = (clientId: string, locale: string) =>
  `${backendUrl()}/pay?token=${payToken(clientId)}&lang=${locale}`

/** So that the applicant can come back and pay later. */
export async function sendPaymentLink(req: MedusaRequest, client: ClientRecord) {
  const config = (client.config ?? {}) as { defaultLanguage?: string }
  const locale = config.defaultLanguage ?? "en"
  try {
    const notifications = req.scope.resolve(Modules.NOTIFICATION) as any
    await notifications.createNotifications({
      to: client.contact_email,
      channel: "email",
      template: "payment-link",
      data: { locale, store: client.name, link: payUrl(client.id, locale) },
    })
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[payment] link not sent: ${(error as Error).message}`)
  }
}
