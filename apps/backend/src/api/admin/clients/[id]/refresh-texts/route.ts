import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { refreshLegalTexts } from "../../../../../utils/store-market"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const languages = await refreshLegalTexts(req.scope, req.params.id)
  if (!languages) {
    res.status(404).json({ message: "Boutique introuvable" })
    return
  }
  res.json({ success: true, languages })
}
