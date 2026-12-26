import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { settleKkiapay } from "../../../utils/mark-paid"
import { PAY_TEXT, payingClient } from "../../../utils/pay-page"
import { kkiapayEnabled } from "../../../utils/payments"
import { pageLocale, publicPage } from "../../../utils/public-page"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const t = PAY_TEXT[pageLocale(req)]
  const body = (req.body ?? {}) as { token?: string; transactionId?: string }
  const client = await payingClient(req, body.token)
  if (!client || !kkiapayEnabled()) return publicPage(res, 410, t.expired, "")
  let paid = false
  try {
    paid = await settleKkiapay(req.scope, client.id, String(body.transactionId ?? ""))
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`[payment] kkiapay ${client.slug}: ${(error as Error).message}`)
  }
  publicPage(res, 200, t.title, `<p>${paid ? t.paid : t.pending}</p>`)
}
