import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { readThemeToken } from "../../../utils/theme-token"
import { themeState } from "../../../utils/theme-store"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const token = readThemeToken(req.query.token as string | undefined, "preview")
  if (!token?.locale) {
    res.status(401).json({ error: "Invalid or expired preview link" })
    return
  }
  const { draft, published } = await themeState(req.scope, token.owner, token.locale)
  res.setHeader("Cache-Control", "no-store")
  res.json({ sections: (draft ?? published)?.sections ?? [] })
}
