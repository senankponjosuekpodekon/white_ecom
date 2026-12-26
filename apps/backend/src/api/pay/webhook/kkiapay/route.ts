import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { kkiapayEnabled } from "../../../../utils/payments"
import { findClientById, settleKkiapay } from "../../../../utils/mark-paid"
import { deliveryState } from "../../../../utils/deliver-store"

// The notification only names a transaction: KKiaPay is then asked about it.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as { transactionId?: unknown; partnerId?: unknown }
  if (kkiapayEnabled() && body.transactionId && body.partnerId) {
    const clientId = String(body.partnerId)
    const client = await findClientById(req.scope, clientId).catch(() => undefined)
    // Do not spend provider verification quota on notifications that cannot
    // correspond to a pending local setup payment.
    if (client && !deliveryState(client).paidAt) {
      await settleKkiapay(req.scope, clientId, String(body.transactionId))
    }
  }
  res.json({ received: true })
}
