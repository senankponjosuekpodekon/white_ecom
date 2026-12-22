import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAgent } from "../../../../utils/agent-auth"
import { publish } from "../../../../utils/theme-api"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const agent = await requireAgent(req, res)
  if (!agent) return
  if (!agent.publish) {
    res.status(403).json({ error: "This token can only write drafts" })
    return
  }
  await publish(req, res, agent.owner)
}
