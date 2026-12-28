import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { payableOrder, resultUrl, settleOrder } from "../../../utils/order-pay"
import { pageLocale, publicPage } from "../../../utils/public-page"
import { cleanToken, PAY_TEXT } from "../../../utils/pay-page"
import { readThemeToken } from "../../../utils/theme-token"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const token = readThemeToken(cleanToken(req.query.token), "order")
  const order = token ? await payableOrder(req.scope, token.owner) : null
  if (!order) return publicPage(res, 410, PAY_TEXT[locale].expired, "")
  // The query string says nothing we trust: the provider is asked.
  await settleOrder(req.scope, order.id)
  res.redirect(303, resultUrl(order, locale))
}
