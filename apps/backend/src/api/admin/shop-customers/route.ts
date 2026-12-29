import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { adminStore } from "../../../utils/shop-admin"
import { storeCustomers } from "../../../utils/store-customers"

// The people who ordered from this store, and only them.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  res.json({ lang: store.lang, customers: await storeCustomers(req.scope, store.channel) })
}
