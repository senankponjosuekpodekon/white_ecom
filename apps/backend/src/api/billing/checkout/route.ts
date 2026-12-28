import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { escapeHtml } from "../../../modules/email/platform-emails"
import { startSubscriptionPayment, subscriptionFee } from "../../../utils/billing"
import { BILLING_TEXT } from "../../../utils/billing-page"
import type { GatewayId } from "../../../utils/gateways"
import { backendUrl } from "../../../utils/invite"
import { kkiapayButton } from "../../../utils/kkiapay-widget"
import { findClientById } from "../../../utils/mark-paid"
import { cleanToken, PAY_TEXT } from "../../../utils/pay-page"
import { platformKeys, platformSandbox } from "../../../utils/platform-payments"
import { pageLocale, publicPage } from "../../../utils/public-page"
import { readThemeToken } from "../../../utils/theme-token"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const t = BILLING_TEXT[locale]
  const body = (req.body ?? {}) as { token?: string; gateway?: string }
  const token = cleanToken(body.token)
  const signed = readThemeToken(token, "billing")
  const client = signed ? await findClientById(req.scope, signed.owner) : null
  if (!client) return publicPage(res, 410, PAY_TEXT[locale].expired, "")
  try {
    const { reference, url } = await startSubscriptionPayment(
      req.scope,
      client,
      body.gateway as GatewayId,
      token,
      locale
    )
    if (url) return res.redirect(303, url)
    publicPage(
      res,
      200,
      t.title,
      kkiapayButton({
        label: `${t.pay} KKiaPay`,
        action: `${backendUrl()}/billing?lang=${locale}`,
        token,
        options: {
          amount: subscriptionFee(),
          key: platformKeys("kkiapay").public_key,
          sandbox: platformSandbox("kkiapay"),
          partnerId: reference,
          data: reference,
          email: escapeHtml(client.contact_email),
        },
      })
    )
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`[billing] ${client.slug}: ${(error as Error).message}`)
    publicPage(res, 502, t.title, `<p>${t.error}</p>`)
  }
}
