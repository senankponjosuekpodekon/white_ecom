import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveRequestClient } from "../../../utils/client-resolver"
import { paymentMethods } from "../../../utils/shop-payments"

/** null for the platform's own store, which keeps Medusa's payment providers. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const client = await resolveRequestClient(req)
  const currency = String(req.query.currency ?? "").toLowerCase()
  res.json({
    methods: client ? await paymentMethods(req.scope, client.id, currency) : null,
  })
}
