import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deliveryState } from "../../../../utils/deliver-store"
import { listAllClients, settleFedapay } from "../../../../utils/mark-paid"

// The notification only names a transaction: FedaPay is then asked about it.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as { entity?: { id?: unknown } }
  const id = String(body.entity?.id ?? "")
  const client = id
    ? (await listAllClients(req.scope)).find((c) => deliveryState(c).fedapay?.includes(id) || deliveryState(c).fedapayAttempts?.some((attempt) => attempt.id === id))
    : undefined
  if (client) await settleFedapay(req.scope, client)
  res.json({ received: true })
}
