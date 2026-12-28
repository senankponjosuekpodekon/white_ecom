import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requireAgent } from "../../../utils/agent-auth"
import { readTheme, writeDraft } from "../../../utils/theme-api"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const agent = await requireAgent(req, res)
  if (agent) await readTheme(req, res, agent.owner)
}

export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const agent = await requireAgent(req, res)
  if (agent) await writeDraft(req, res, agent.owner, "agent")
}
