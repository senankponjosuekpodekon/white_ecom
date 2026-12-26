import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireUser, tenantClient } from "../api/admin/utils"

/** The store a merchant page works on, with the language to write it in. */
export async function adminStore(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return null
  const client = await tenantClient(req)
  if (!client?.sales_channel_id) {
    res.status(404).json({ error: "No store for this account" })
    return null
  }
  const config = (client.config ?? {}) as { defaultLanguage?: string; defaultCurrency?: string }
  return {
    client,
    channel: client.sales_channel_id,
    lang: config.defaultLanguage ?? "en",
    currency: config.defaultCurrency ?? "eur",
  }
}
