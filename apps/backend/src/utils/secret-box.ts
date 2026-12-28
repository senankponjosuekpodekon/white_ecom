import crypto from "crypto"

// AES-256-GCM for the merchants' provider keys. Set PAYMENT_ENCRYPTION_KEY so
// that rotating JWT_SECRET does not make stored keys unreadable.
function key(): Buffer {
  const secret = process.env.PAYMENT_ENCRYPTION_KEY || process.env.JWT_SECRET
  if (!secret) throw new Error("PAYMENT_ENCRYPTION_KEY is not set")
  return crypto.createHash("sha256").update(`shop-secrets:${secret}`).digest()
}

export function seal(value: unknown): string {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv)
  const data = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64")
}

export function open<T>(sealed: string | null | undefined): T | null {
  if (!sealed) return null
  try {
    const raw = Buffer.from(sealed, "base64")
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12))
    decipher.setAuthTag(raw.subarray(12, 28))
    const data = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()])
    return JSON.parse(data.toString()) as T
  } catch {
    return null
  }
}
