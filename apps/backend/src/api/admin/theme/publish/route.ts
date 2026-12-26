import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { publish } from "../../../../utils/theme-api"
import { PLATFORM_OWNER } from "../../../../utils/theme-store"
import { requireUser, tenantClient } from "../../utils"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const client = await tenantClient(req)
  await publish(req, res, client?.id ?? PLATFORM_OWNER)
}
