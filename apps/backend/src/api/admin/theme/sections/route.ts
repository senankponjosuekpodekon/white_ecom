import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveClientContent } from "../../../../utils/client-config"
import type { ClientContent } from "../../../../utils/default-content"
import { invalid } from "../../../../utils/theme-api"
import { localeSchema, sectionsSchema } from "../../../../utils/theme-schema"
import { PLATFORM_OWNER, publishDraft, saveDraft } from "../../../../utils/theme-store"
import { requireUser, tenantClient } from "../../utils"

const supportedLocales = ["fr", "en"]

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const client = await tenantClient(req)
  const content = await resolveClientContent(req.scope, client)
  const locale = supportedLocales.includes(req.query.locale as string)
    ? (req.query.locale as string)
    : "fr"
  const localized = content[locale as keyof ClientContent] ?? content.fr ?? content.en ?? {}
  res.json({
    minimog: localized.minimog ?? { sections: [], sectionOrder: [] },
  })
}

// Kept for the admin screens: save and publish in one step, with the same
// validation and history as /admin/theme.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const body = req.body as { locale?: string; minimog?: { sections?: unknown; sectionOrder?: string[] } }
  const locale = localeSchema.safeParse(body?.locale ?? "fr")
  if (!locale.success) return invalid(res, locale.error)
  const sections = sectionsSchema.safeParse(body?.minimog?.sections)
  if (!sections.success) return invalid(res, sections.error)

  const order = body.minimog?.sectionOrder
  const ordered = order
    ? [...sections.data].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    : sections.data
  const client = await tenantClient(req)
  const owner = client?.id ?? PLATFORM_OWNER
  await saveDraft(req.scope, { owner, locale: locale.data, sections: ordered, author: "admin" })
  await publishDraft(req.scope, owner, locale.data)
  res.status(200).json({ ok: true })
}
