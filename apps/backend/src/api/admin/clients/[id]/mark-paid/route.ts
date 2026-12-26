import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { markPaid } from "../../../../../utils/mark-paid"
import { requireSuperAdmin } from "../../../utils"

/** The operator records a bank transfer; the delivery then runs by itself. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireSuperAdmin(req, res))) return
  const paid = await markPaid(req.scope, req.params.id, "transfer")
  res.status(paid ? 200 : 404).json({ success: paid })
}
