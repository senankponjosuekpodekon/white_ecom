import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { invalid } from "../../../../utils/theme-api"
import { signThemeToken } from "../../../../utils/theme-token"
import { PLATFORM_OWNER } from "../../../../utils/theme-store"
import { requireSuperAdmin, tenantClient } from "../../utils"

const schema = z.object({
  hours: z.number().int().min(1).max(168).default(24),
  can_publish: z.boolean().default(false),
})

// Token handed to the AI agent for one delivery.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireSuperAdmin(req, res))) return
  const body = schema.safeParse(req.body ?? {})
  if (!body.success) return invalid(res, body.error)
  const client = await tenantClient(req)
  const requested = req.headers["x-admin-client"]
  if ((Array.isArray(requested) ? requested[0] : requested) && !client) {
    res.status(404).json({ error: "Unknown tenant" })
    return
  }
  const token = signThemeToken(
    { kind: "agent", owner: client?.id ?? PLATFORM_OWNER, publish: body.data.can_publish },
    body.data.hours * 3600
  )
  res.json({ token, expires_in: body.data.hours * 3600, can_publish: body.data.can_publish })
}
