import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { refundSetupFee } from "../../../../../utils/mark-paid"
import { requireSuperAdmin } from "../../../utils"

const MESSAGES = {
  done: [200, "Remboursement enregistré."],
  "not-paid": [409, "Aucun paiement à rembourser."],
  "manual-required": [422, "Remboursez depuis FedaPay ou votre banque, puis confirmez."],
} as const

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireSuperAdmin(req, res))) return
  const manual = (req.body as { manual?: boolean } | undefined)?.manual === true
  try {
    const result = await refundSetupFee(req.scope, req.params.id, manual)
    const [status, message] = MESSAGES[result]
    res.status(status).json({ result, message })
  } catch (error) {
    res.status(502).json({ message: (error as Error).message })
  }
}
