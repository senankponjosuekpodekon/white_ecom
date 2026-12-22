import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { readThemeToken, type ThemeToken } from "./theme-token"
import { findOwner } from "./theme-store"

export async function requireAgent(
  req: MedusaRequest,
  res: MedusaResponse
): Promise<ThemeToken | null> {
  const bearer = req.headers.authorization?.replace(/^Bearer /i, "")
  const token = readThemeToken(bearer, "agent")
  if (!token) {
    res.status(401).json({ error: "Unauthorized" })
    return null
  }
  // Refuses tokens of a store suspended since they were issued.
  await findOwner(req.scope, token.owner)
  return token
}
