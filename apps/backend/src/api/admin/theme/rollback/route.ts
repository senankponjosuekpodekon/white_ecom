import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { invalid } from "../../../../utils/theme-api"
import { localeSchema } from "../../../../utils/theme-schema"
import { PLATFORM_OWNER, rollback } from "../../../../utils/theme-store"
import { requireUser, tenantClient } from "../../utils"

const schema = z.object({ locale: localeSchema, version_id: z.string().optional() })

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const body = schema.safeParse(req.body)
  if (!body.success) return invalid(res, body.error)
  const client = await tenantClient(req)
  await rollback(req.scope, client?.id ?? PLATFORM_OWNER, body.data.locale, body.data.version_id)
  res.json({ success: true })
}
