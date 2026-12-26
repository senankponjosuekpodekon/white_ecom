import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../../modules/client"
import type ClientModuleService from "../../modules/client/service"
import type { ClientRecord } from "../../utils/client-resolver"
import { updateDelivery, deliveryState, autoDelivery } from "../../utils/deliver-store"
import { publicPage, pageLocale } from "../../utils/public-page"
import { sendPaymentLink, payUrl } from "../../utils/pay-link"
import { setupFee } from "../../utils/payments"
import { readThemeToken } from "../../utils/theme-token"

const TEXT = {
  fr: { title: "Confirmez votre demande", button: "Créer ma boutique", done: "Votre boutique est en préparation. Vous recevrez vos accès par e-mail.", expired: "Ce lien n'est plus valable." },
  en: { title: "Confirm your request", button: "Create my store", done: "Your store is being prepared. You will receive your access by email.", expired: "This link is no longer valid." },
  de: { title: "Anfrage bestätigen", button: "Meinen Shop erstellen", done: "Ihr Shop wird eingerichtet. Ihre Zugangsdaten erhalten Sie per E-Mail.", expired: "Dieser Link ist nicht mehr gültig." },
  es: { title: "Confirme su solicitud", button: "Crear mi tienda", done: "Estamos preparando su tienda. Recibirá sus datos de acceso por correo.", expired: "Este enlace ya no es válido." },
  pt: { title: "Confirme seu pedido", button: "Criar minha loja", done: "Sua loja está sendo preparada. Você receberá seus dados de acesso por e-mail.", expired: "Este link não é mais válido." },
}

async function findClient(req: MedusaRequest, raw: unknown) {
  const token = readThemeToken(typeof raw === "string" ? raw : undefined, "confirm")
  if (!token || !autoDelivery()) return null
  const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
  const [client] = (await service.listClients(
    { id: token.owner },
    {}
  )) as unknown as ClientRecord[]
  return client && client.status !== "rejected" ? client : null
}

// The link opens a button: mail scanners that follow links create nothing.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const t = TEXT[pageLocale(req)]
  if (!(await findClient(req, req.query.token))) return publicPage(res, 410, t.expired, "")
  const token = String(req.query.token).replace(/[^\w.-]/g, "")
  publicPage(res, 200, t.title, `<form method="post" action="/confirm"><input type="hidden" name="token" value="${token}"><button>${t.button}</button></form>`)
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const t = TEXT[pageLocale(req)]
  const client = await findClient(req, (req.body as { token?: string })?.token)
  if (!client) return publicPage(res, 410, t.expired, "")
  const due = setupFee() > 0 && !deliveryState(client).paidAt
  if (!deliveryState(client).confirmedAt) {
    await updateDelivery(req.scope, client.id, { confirmedAt: new Date().toISOString() })
    if (due) {
      await sendPaymentLink(req, client)
    } else {
      const events = req.scope.resolve(Modules.EVENT_BUS) as any
      await events.emit({ name: "client.confirmed", data: { id: client.id } })
    }
  }
  if (due) return res.redirect(303, payUrl(client.id, pageLocale(req)))
  publicPage(res, 200, t.done, "")
}
