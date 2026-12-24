import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { readThemeToken } from "../../utils/theme-token"

const TEXT = {
  fr: { title: "Choisissez votre mot de passe", label: "Mot de passe (10 caractères minimum)", button: "Activer mon accès", done: "Votre accès est activé.", login: "Se connecter", expired: "Ce lien n'est plus valable. Demandez-en un nouveau." },
  en: { title: "Choose your password", label: "Password (at least 10 characters)", button: "Activate my account", done: "Your account is active.", login: "Sign in", expired: "This link is no longer valid. Ask for a new one." },
  de: { title: "Passwort wählen", label: "Passwort (mindestens 10 Zeichen)", button: "Zugang aktivieren", done: "Ihr Zugang ist aktiv.", login: "Anmelden", expired: "Dieser Link ist nicht mehr gültig. Fordern Sie einen neuen an." },
  es: { title: "Elija su contraseña", label: "Contraseña (10 caracteres mínimo)", button: "Activar mi acceso", done: "Su acceso está activado.", login: "Iniciar sesión", expired: "Este enlace ya no es válido. Pida uno nuevo." },
  pt: { title: "Escolha sua senha", label: "Senha (mínimo de 10 caracteres)", button: "Ativar meu acesso", done: "Seu acesso está ativo.", login: "Entrar", expired: "Este link não é mais válido. Peça um novo." },
}

const texts = (req: MedusaRequest) =>
  TEXT[(req.headers["accept-language"] ?? "").slice(0, 2) as keyof typeof TEXT] ?? TEXT.en

function page(res: MedusaResponse, status: number, title: string, body: string) {
  res.status(status)
  res.setHeader("Content-Type", "text/html; charset=utf-8")
  res.setHeader("Referrer-Policy", "no-referrer")
  res.setHeader("Cache-Control", "no-store")
  res.send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;background:#f8fafc;color:#111827;margin:0;padding:32px 16px}main{max-width:380px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px}h1{font-size:20px}label{display:block;font-size:14px;margin:16px 0 6px}input,button,a.b{box-sizing:border-box;width:100%;font-size:16px;padding:12px;border-radius:8px;border:1px solid #d1d5db}button,a.b{display:block;text-align:center;background:#111827;color:#fff;border:0;margin-top:16px;text-decoration:none;cursor:pointer}</style></head><body><main><h1>${title}</h1>${body}</main></body></html>`)
}

async function findUser(req: MedusaRequest, raw: unknown) {
  const token = readThemeToken(typeof raw === "string" ? raw : undefined, "invite")
  if (!token) return null
  const users = req.scope.resolve(Modules.USER) as any
  const [user] = await users.listUsers({ id: token.owner })
  // Single use: the nonce is cleared once the password is set.
  return user && user.metadata?.activation === token.nonce ? user : null
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const t = texts(req)
  const user = await findUser(req, req.query.token)
  if (!user) return page(res, 410, t.expired, "")
  const token = String(req.query.token).replace(/[^\w.-]/g, "")
  page(res, 200, t.title, `<form method="post" action="/activate"><input type="hidden" name="token" value="${token}"><label for="p">${t.label}</label><input id="p" name="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required><button>${t.button}</button></form>`)
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const t = texts(req)
  const body = (req.body ?? {}) as { token?: string; password?: string }
  const user = await findUser(req, body.token)
  const password = body.password ?? ""
  if (!user || password.length < 10 || password.length > 128) {
    return page(res, 410, t.expired, "")
  }
  const auth = req.scope.resolve(Modules.AUTH) as any
  const result = await auth.updateProvider("emailpass", { entity_id: user.email, password })
  if (!result.success) return page(res, 500, t.expired, "")
  const users = req.scope.resolve(Modules.USER) as any
  await users.updateUsers({ id: user.id, metadata: { ...user.metadata, activation: null } })
  page(res, 200, t.done, `<a class="b" href="/app/login">${t.login}</a>`)
}
