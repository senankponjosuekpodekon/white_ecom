import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { SECTION_TYPES, localeSchema, sectionsSchema } from "./theme-schema"
import { signThemeToken } from "./theme-token"
import { publishDraft, saveDraft, themeState } from "./theme-store"

const draftSchema = z.object({
  locale: localeSchema,
  sections: sectionsSchema,
  note: z.string().max(300).optional(),
})

export const invalid = (res: MedusaResponse, error: z.ZodError) =>
  res.status(400).json({ error: "Invalid theme", issues: error.issues.map((i) => i.message) })

export async function readTheme(req: MedusaRequest, res: MedusaResponse, owner: string) {
  const locale = localeSchema.safeParse(req.query.locale ?? "fr")
  if (!locale.success) return invalid(res, locale.error)
  const state = await themeState(req.scope, owner, locale.data)
  const preview = signThemeToken({ kind: "preview", owner, locale: locale.data }, 3600)
  res.json({
    locale: locale.data,
    ...state,
    section_types: SECTION_TYPES,
    preview_path: `/${locale.data}/preview?token=${preview}`,
  })
}

export async function writeDraft(
  req: MedusaRequest,
  res: MedusaResponse,
  owner: string,
  author: string
) {
  const body = draftSchema.safeParse(req.body)
  if (!body.success) return invalid(res, body.error)
  const draft = await saveDraft(req.scope, { owner, author, ...body.data })
  res.json({ draft })
}

export async function publish(req: MedusaRequest, res: MedusaResponse, owner: string) {
  const locale = localeSchema.safeParse((req.body as { locale?: string })?.locale)
  if (!locale.success) return invalid(res, locale.error)
  res.json({ published: await publishDraft(req.scope, owner, locale.data) })
}
