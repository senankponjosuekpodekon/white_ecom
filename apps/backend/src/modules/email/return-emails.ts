import { escapeHtml } from "./platform-emails"

const TEXT = {
  fr: { link: "Demander un retour", linkBody: "Voici le lien pour demander le retour d'articles de votre commande. Il reste valable 30 jours.", open: "Ouvrir", requested: "Demande de retour", requestedBody: "Un acheteur demande à retourner des articles de la commande", update: "Votre retour", approved: "Votre demande de retour est acceptée.", refused: "Votre demande de retour est refusée.", received: "Nous avons bien reçu les articles retournés.", refunded: "Votre remboursement a été effectué", order: "commande" },
  en: { link: "Request a return", linkBody: "Here is the link to request the return of items from your order. It stays valid for 30 days.", open: "Open", requested: "Return request", requestedBody: "A buyer asks to return items from order", update: "Your return", approved: "Your return request is accepted.", refused: "Your return request is declined.", received: "We have received the returned items.", refunded: "Your refund has been made", order: "order" },
  de: { link: "Rücksendung beantragen", linkBody: "Über diesen Link beantragen Sie die Rücksendung von Artikeln Ihrer Bestellung. Er ist 30 Tage gültig.", open: "Öffnen", requested: "Rücksendeanfrage", requestedBody: "Ein Käufer möchte Artikel zurücksenden aus Bestellung", update: "Ihre Rücksendung", approved: "Ihre Rücksendung wurde genehmigt.", refused: "Ihre Rücksendung wurde abgelehnt.", received: "Wir haben die zurückgesendeten Artikel erhalten.", refunded: "Ihre Erstattung wurde veranlasst", order: "Bestellung" },
  es: { link: "Solicitar una devolución", linkBody: "Este es el enlace para solicitar la devolución de artículos de su pedido. Es válido durante 30 días.", open: "Abrir", requested: "Solicitud de devolución", requestedBody: "Un comprador pide devolver artículos del pedido", update: "Su devolución", approved: "Su solicitud de devolución ha sido aceptada.", refused: "Su solicitud de devolución ha sido rechazada.", received: "Hemos recibido los artículos devueltos.", refunded: "Su reembolso se ha realizado", order: "pedido" },
  pt: { link: "Pedir uma devolução", linkBody: "Eis a ligação para pedir a devolução de artigos da sua encomenda. É válida durante 30 dias.", open: "Abrir", requested: "Pedido de devolução", requestedBody: "Um comprador pede para devolver artigos da encomenda", update: "A sua devolução", approved: "O seu pedido de devolução foi aceite.", refused: "O seu pedido de devolução foi recusado.", received: "Recebemos os artigos devolvidos.", refunded: "O seu reembolso foi efetuado", order: "encomenda" },
}

export const RETURN_TEMPLATES = ["return-link", "return-requested", "return-update"]

export function returnEmail(template: string, data: Record<string, unknown>) {
  const lang = String(data.locale ?? "en").slice(0, 2) as keyof typeof TEXT
  const t = TEXT[lang] ?? TEXT.en
  const store = String(data.store ?? "")
  const number = data.number ? ` #${data.number}` : ""
  const link = data.link ? String(data.link) : ""
  const status = data.status as "approved" | "refused" | "received" | "refunded"
  const [title, body] =
    template === "return-link"
      ? [t.link, t.linkBody]
      : template === "return-requested"
        ? [t.requested, `${t.requestedBody}${number}.`]
        : [t.update, `${t[status] ?? ""}${data.amount ? ` : ${data.amount}` : ""}`]
  const extra = [data.reason, data.note].filter(Boolean).map((v) => `<p>${escapeHtml(String(v))}</p>`).join("")
  return {
    subject: `${store} — ${title}${number}`.trim(),
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
      <h2 style="margin-bottom:4px">${escapeHtml(store)}</h2>
      <p>${escapeHtml(body)}</p>${extra}
      ${link ? `<p><a href="${escapeHtml(link)}">${t.open}</a></p>` : ""}
    </div>`,
  }
}
