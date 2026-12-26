import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { settleSubscription } from "../../../utils/billing"
import { BILLING_TEXT } from "../../../utils/billing-page"
import { cleanToken, PAY_TEXT } from "../../../utils/pay-page"
import { pageLocale, publicPage } from "../../../utils/public-page"
import { readThemeToken } from "../../../utils/theme-token"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const t = BILLING_TEXT[locale]
  const token = readThemeToken(cleanToken(req.query.token), "billing")
  if (!token) return publicPage(res, 410, PAY_TEXT[locale].expired, "")
  // The query string says nothing we trust: the provider is asked.
  const paid = await settleSubscription(req.scope, token.owner)
  publicPage(res, 200, t.title, `<p>${paid ? t.paid : t.pending}</p>`)
}
