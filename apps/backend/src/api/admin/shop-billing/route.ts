import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { billingOf, billingUrl, subscriptionFee } from "../../../utils/billing"
import { platformCurrency } from "../../../utils/platform-payments"
import { adminStore } from "../../../utils/shop-admin"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const billing = await billingOf(req.scope, store.client.id)
  res.json({
    lang: store.lang,
    fee: subscriptionFee(),
    currency: platformCurrency(),
    paidUntil: billing.paidUntil ?? null,
    payments: (billing.payments ?? []).slice(-12).reverse(),
    link: subscriptionFee() ? billingUrl(store.client.id, store.lang) : null,
  })
}
