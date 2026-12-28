import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { publicPage, pageLocale } from "../../utils/public-page"
import { readThemeToken } from "../../utils/theme-token"

const TEXT = {
  fr: { title: "Choisissez votre mot de passe", label: "Mot de passe (10 caractères minimum)", button: "Activer mon accès", done: "Votre accès est activé.", login: "Se connecter", expired: "Ce lien n'est plus valable. Demandez-en un nouveau." },
  en: { title: "Choose your password", label: "Password (at least 10 characters)", button: "Activate my account", done: "Your account is active.", login: "Sign in", expired: "This link is no longer valid. Ask for a new one." },
  de: { title: "Passwort wählen", label: "Passwort (mindestens 10 Zeichen)", button: "Zugang aktivieren", done: "Ihr Zugang ist aktiv.", login: "Anmelden", expired: "Dieser Link ist nicht mehr gültig. Fordern Sie einen neuen an." },
  es: { title: "Elija su contraseña", label: "Contraseña (mínimo 10 caracteres)", button: "Activar mi acceso", done: "Su acceso está activado.", login: "Iniciar sesión", expired: "Este enlace ya no es válido. Pida uno nuevo." },
  pt: { title: "Escolha sua senha", label: "Senha (mínimo de 10 caracteres)", button: "Ativar meu acesso", done: "Seu acesso está ativo.", login: "Entrar", expired: "Este link não é mais válido. Peça um novo." },
}

const texts = (req: MedusaRequest) => TEXT[pageLocale(req)]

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
  if (!user) return publicPage(res, 410, t.expired, "")
  const token = String(req.query.token).replace(/[^\w.-]/g, "")
  publicPage(res, 200, t.title, `<form method="post" action="/activate"><input type="hidden" name="token" value="${token}"><label for="p">${t.label}</label><input id="p" name="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required><button>${t.button}</button></form>`)
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const t = texts(req)
  const body = (req.body ?? {}) as { token?: string; password?: string }
  const user = await findUser(req, body.token)
  const password = body.password ?? ""
  if (!user || password.length < 10 || password.length > 128) {
    return publicPage(res, 410, t.expired, "")
  }
  const auth = req.scope.resolve(Modules.AUTH) as any
  const result = await auth.updateProvider("emailpass", { entity_id: user.email, password })
  if (!result.success) return publicPage(res, 500, t.expired, "")
  const users = req.scope.resolve(Modules.USER) as any
  await users.updateUsers({ id: user.id, metadata: { ...user.metadata, activation: null } })
  publicPage(res, 200, t.done, `<a class="b" href="/app/login">${t.login}</a>`)
}
