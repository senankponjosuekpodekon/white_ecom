import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { readTheme, writeDraft } from "../../../utils/theme-api"
import { PLATFORM_OWNER } from "../../../utils/theme-store"
import { requireUser, tenantClient } from "../utils"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const client = await tenantClient(req)
  await readTheme(req, res, client?.id ?? PLATFORM_OWNER)
}

export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const client = await tenantClient(req)
  await writeDraft(req, res, client?.id ?? PLATFORM_OWNER, "admin")
}
