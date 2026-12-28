import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { billingOf, extendSubscription, subscriptionFee } from "../../../../../utils/billing"
import { requireSuperAdmin } from "../../../utils"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireSuperAdmin(req, res))) return
  res.json({ billing: await billingOf(req.scope, req.params.id) })
}

/** A month received by transfer or cash. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireSuperAdmin(req, res))) return
  if (!subscriptionFee()) {
    res.status(409).json({ error: "No subscription fee configured" })
    return
  }
  // One per store and day, so that a double click adds one month.
  const reference = `manual-${req.params.id}-${new Date().toISOString().slice(0, 10)}`
  const done = await extendSubscription(req.scope, req.params.id, "transfer", reference)
  res.status(done ? 200 : 404).json({ billing: await billingOf(req.scope, req.params.id) })
}
