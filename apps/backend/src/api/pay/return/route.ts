import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deliveryState } from "../../../utils/deliver-store"
import { settleFedapay } from "../../../utils/mark-paid"
import { PAY_TEXT, payingClient } from "../../../utils/pay-page"
import { pageLocale, publicPage } from "../../../utils/public-page"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const t = PAY_TEXT[pageLocale(req)]
  const client = await payingClient(req, req.query.token)
  if (!client) return publicPage(res, 410, t.expired, "")
  // The query string says nothing we trust: the provider is asked.
  const paid =
    !!deliveryState(client).paidAt ||
    (await settleFedapay(req.scope, client).catch(() => false))
  publicPage(res, 200, t.title, `<p>${paid ? t.paid : t.pending}</p>`)
}
