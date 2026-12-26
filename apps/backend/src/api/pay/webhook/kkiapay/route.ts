import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { kkiapayEnabled } from "../../../../utils/payments"
import { settleKkiapay } from "../../../../utils/mark-paid"

// The notification only names a transaction: KKiaPay is then asked about it.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as { transactionId?: unknown; partnerId?: unknown }
  if (kkiapayEnabled() && body.transactionId && body.partnerId) {
    await settleKkiapay(req.scope, String(body.partnerId), String(body.transactionId))
  }
  res.json({ received: true })
}
