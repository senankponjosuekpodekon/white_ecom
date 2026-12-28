import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { deliveryState } from "../../../utils/deliver-store"
import type { GatewayId } from "../../../utils/gateways"
import { cleanToken, PAY_TEXT, payingClient } from "../../../utils/pay-page"
import { pageLocale, publicPage } from "../../../utils/public-page"
import { settleSetup, startSetupPayment } from "../../../utils/setup-online"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const t = PAY_TEXT[locale]
  const body = (req.body ?? {}) as { token?: string; gateway?: string }
  const client = await payingClient(req, body.token)
  if (!client || deliveryState(client).paidAt) return publicPage(res, 410, t.expired, "")
  try {
    const url = await startSetupPayment(
      req.scope,
      client,
      body.gateway as GatewayId,
      cleanToken(body.token),
      locale
    )
    res.redirect(303, url)
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`[payment] ${client.slug}: ${(error as Error).message}`)
    publicPage(res, 502, t.title, `<p>${t.error}</p>`)
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const t = PAY_TEXT[pageLocale(req)]
  const client = await payingClient(req, req.query.token)
  if (!client) return publicPage(res, 410, t.expired, "")
  const paid = !!deliveryState(client).paidAt || (await settleSetup(req.scope, client))
  publicPage(res, 200, t.title, `<p>${paid ? t.paid : t.pending}</p>`)
}
