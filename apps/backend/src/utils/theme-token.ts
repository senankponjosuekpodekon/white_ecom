import crypto from "crypto"

// Short-lived signed tokens: "agent" edits one store's theme, "preview" reads
// its draft. Neither gives any other access.
export type ThemeToken = {
  kind: "agent" | "preview" | "invite" | "confirm" | "pay" | "order" | "billing" | "return"
  owner: string
  exp: number
  publish?: boolean
  locale?: string
  nonce?: string
}

function signature(body: string): string {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error("JWT_SECRET is not set")
  return crypto.createHmac("sha256", `theme:${secret}`).update(body).digest("base64url")
}

export function signThemeToken(
  token: Omit<ThemeToken, "exp">,
  ttlSeconds: number
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const body = Buffer.from(JSON.stringify({ ...token, exp })).toString("base64url")
  return `${body}.${signature(body)}`
}

export function readThemeToken(
  raw: string | undefined,
  kind: ThemeToken["kind"]
): ThemeToken | null {
  const [body, mac, extra] = (raw ?? "").split(".")
  if (!body || !mac || extra !== undefined) return null
  const expected = Buffer.from(signature(body))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
    return null
  }
  const token = JSON.parse(Buffer.from(body, "base64url").toString()) as ThemeToken
  return token.kind === kind && token.exp > Date.now() / 1000 ? token : null
}
