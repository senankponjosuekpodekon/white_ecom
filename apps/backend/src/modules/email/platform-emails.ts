// Emails between the platform and merchants, in the merchant's language.
export const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string
  )

const TEXT = {
  fr: {
    received: (s: string) => `Nous avons reçu votre demande pour ${s}`,
    receivedBody: "Merci. Notre équipe la vérifie et prépare votre boutique. Vous recevrez vos accès par e-mail.",
    access: (s: string) => `Votre boutique ${s} est prête`,
    accessBody: (h: number) => `Choisissez votre mot de passe pour accéder à votre espace de gestion. Ce lien est valable ${h} heures et ne sert qu'une fois.`,
    accessButton: "Choisir mon mot de passe",
    admin: "Votre espace de gestion",
    shop: "Votre boutique",
    reset: "Réinitialisation de votre mot de passe",
    resetBody: "Ce lien est valable 15 minutes. Si vous n'avez rien demandé, ignorez cet e-mail.",
    resetButton: "Choisir un nouveau mot de passe",
  },
  en: {
    received: (s: string) => `We received your request for ${s}`,
    receivedBody: "Thank you. Our team is reviewing it and preparing your store. You will receive your access by email.",
    access: (s: string) => `Your store ${s} is ready`,
    accessBody: (h: number) => `Choose your password to open your dashboard. This link is valid for ${h} hours and works once.`,
    accessButton: "Choose my password",
    admin: "Your dashboard",
    shop: "Your store",
    reset: "Reset your password",
    resetBody: "This link is valid for 15 minutes. If you did not ask for it, ignore this email.",
    resetButton: "Choose a new password",
  },
  de: {
    received: (s: string) => `Wir haben Ihre Anfrage für ${s} erhalten`,
    receivedBody: "Vielen Dank. Unser Team prüft sie und richtet Ihren Shop ein. Ihre Zugangsdaten erhalten Sie per E-Mail.",
    access: (s: string) => `Ihr Shop ${s} ist bereit`,
    accessBody: (h: number) => `Wählen Sie Ihr Passwort, um Ihren Verwaltungsbereich zu öffnen. Der Link ist ${h} Stunden gültig und kann nur einmal verwendet werden.`,
    accessButton: "Passwort wählen",
    admin: "Ihr Verwaltungsbereich",
    shop: "Ihr Shop",
    reset: "Passwort zurücksetzen",
    resetBody: "Der Link gilt 15 Minuten. Falls Sie ihn nicht angefordert haben, ignorieren Sie diese E-Mail.",
    resetButton: "Neues Passwort wählen",
  },
  es: {
    received: (s: string) => `Hemos recibido su solicitud para ${s}`,
    receivedBody: "Gracias. Nuestro equipo la está revisando y está preparando su tienda. Recibirá sus datos de acceso por correo.",
    access: (s: string) => `Su tienda ${s} está lista`,
    accessBody: (h: number) => `Elija su contraseña para abrir su panel. Este enlace es válido durante ${h} horas y solo puede usarse una vez.`,
    accessButton: "Elegir mi contraseña",
    admin: "Su panel",
    shop: "Su tienda",
    reset: "Restablecer su contraseña",
    resetBody: "Este enlace es válido durante 15 minutos. Si no lo ha solicitado, ignore este correo.",
    resetButton: "Elegir una nueva contraseña",
  },
  pt: {
    received: (s: string) => `Recebemos seu pedido para ${s}`,
    receivedBody: "Obrigado. Nossa equipe está analisando e preparando sua loja. Você receberá seus dados de acesso por e-mail.",
    access: (s: string) => `Sua loja ${s} está pronta`,
    accessBody: (h: number) => `Escolha sua senha para abrir seu painel. Este link vale por ${h} horas e só funciona uma vez.`,
    accessButton: "Escolher minha senha",
    admin: "Seu painel",
    shop: "Sua loja",
    reset: "Redefinir sua senha",
    resetBody: "Este link vale por 15 minutos. Se você não pediu, ignore este e-mail.",
    resetButton: "Escolher uma nova senha",
  },
}

const RECEIPT = {
  fr: { receipt: "Reçu de paiement", refund: "Remboursement", number: "Numéro", date: "Date", object: "Boutique", amount: "Montant", method: "Moyen de paiement", transfer: "virement", note: "Ce reçu n'est pas une facture fiscale." },
  en: { receipt: "Payment receipt", refund: "Refund", number: "Number", date: "Date", object: "Store", amount: "Amount", method: "Payment method", transfer: "bank transfer", note: "This receipt is not a tax invoice." },
  de: { receipt: "Zahlungsbeleg", refund: "Rückerstattung", number: "Nummer", date: "Datum", object: "Shop", amount: "Betrag", method: "Zahlungsart", transfer: "Überweisung", note: "Dieser Beleg ist keine steuerliche Rechnung." },
  es: { receipt: "Recibo de pago", refund: "Reembolso", number: "Número", date: "Fecha", object: "Tienda", amount: "Importe", method: "Medio de pago", transfer: "transferencia", note: "Este recibo no es una factura fiscal." },
  pt: { receipt: "Recibo de pagamento", refund: "Reembolso", number: "Número", date: "Data", object: "Loja", amount: "Valor", method: "Meio de pagamento", transfer: "transferência", note: "Este recibo não é uma nota fiscal." },
}

const PAYMENT = {
  fr: { subject: (s: string) => `Paiement de votre boutique ${s}`, body: "Votre adresse est confirmée. Réglez les frais de création pour que votre boutique soit créée. Ce lien est valable 7 jours.", button: "Payer" },
  en: { subject: (s: string) => `Payment for your store ${s}`, body: "Your address is confirmed. Pay the setup fee so that your store is created. This link is valid for 7 days.", button: "Pay" },
  de: { subject: (s: string) => `Zahlung für Ihren Shop ${s}`, body: "Ihre Adresse ist bestätigt. Bezahlen Sie die Einrichtungsgebühr, damit Ihr Shop erstellt wird. Der Link ist 7 Tage gültig.", button: "Bezahlen" },
  es: { subject: (s: string) => `Pago de su tienda ${s}`, body: "Su correo está confirmado. Pague los gastos de creación para que se cree su tienda. El enlace es válido durante 7 días.", button: "Pagar" },
  pt: { subject: (s: string) => `Pagamento da sua loja ${s}`, body: "Seu e-mail está confirmado. Pague a taxa de criação para que sua loja seja criada. O link vale por 7 dias.", button: "Pagar" },
}

const SUBSCRIPTION = {
  fr: { due: (s: string) => `Abonnement de ${s} à renouveler`, dueBody: "Votre abonnement arrive à échéance le", off: (s: string) => `Boutique ${s} suspendue`, offBody: "Sans paiement, votre boutique n'est plus en ligne. Vos données sont conservées ; le paiement la réactive.", button: "Payer l'abonnement" },
  en: { due: (s: string) => `Renew the subscription of ${s}`, dueBody: "Your subscription ends on", off: (s: string) => `Store ${s} suspended`, offBody: "Without payment your store is offline. Your data is kept; paying reactivates it.", button: "Pay the subscription" },
  de: { due: (s: string) => `Abonnement für ${s} verlängern`, dueBody: "Ihr Abonnement endet am", off: (s: string) => `Shop ${s} gesperrt`, offBody: "Ohne Zahlung ist Ihr Shop offline. Ihre Daten bleiben erhalten; die Zahlung schaltet ihn wieder frei.", button: "Abonnement bezahlen" },
  es: { due: (s: string) => `Renueve la suscripción de ${s}`, dueBody: "Su suscripción termina el", off: (s: string) => `Tienda ${s} suspendida`, offBody: "Sin pago, su tienda está fuera de línea. Sus datos se conservan; el pago la reactiva.", button: "Pagar la suscripción" },
  pt: { due: (s: string) => `Renove a assinatura de ${s}`, dueBody: "Sua assinatura termina em", off: (s: string) => `Loja ${s} suspensa`, offBody: "Sem pagamento, sua loja fica fora do ar. Seus dados são mantidos; o pagamento a reativa.", button: "Pagar a assinatura" },
}

const CONFIRM = {
  fr: { subject: (s: string) => `Confirmez la création de ${s}`, body: "Confirmez votre adresse e-mail pour que votre boutique soit créée. Le lien est valable 48 heures. Si vous n'avez rien demandé, ignorez ce message.", button: "Confirmer" },
  en: { subject: (s: string) => `Confirm the creation of ${s}`, body: "Confirm your email address so that your store is created. The link is valid for 48 hours. If you did not ask for it, ignore this message.", button: "Confirm" },
  de: { subject: (s: string) => `Bestätigen Sie die Erstellung von ${s}`, body: "Bestätigen Sie Ihre E-Mail-Adresse, damit Ihr Shop erstellt wird. Der Link gilt 48 Stunden. Falls Sie nichts angefordert haben, ignorieren Sie diese Nachricht.", button: "Bestätigen" },
  es: { subject: (s: string) => `Confirme la creación de ${s}`, body: "Confirme su correo para que se cree su tienda. El enlace es válido durante 48 horas. Si no ha solicitado nada, ignore este mensaje.", button: "Confirmar" },
  pt: { subject: (s: string) => `Confirme a criação de ${s}`, body: "Confirme seu e-mail para que sua loja seja criada. O link vale por 48 horas. Se você não pediu nada, ignore esta mensagem.", button: "Confirmar" },
}

const ORDER = {
  fr: { subject: (n: unknown, s: string) => `Nouvelle commande n° ${n} sur ${s}`, total: "Montant", button: "Voir la commande" },
  en: { subject: (n: unknown, s: string) => `New order #${n} on ${s}`, total: "Total", button: "View the order" },
  de: { subject: (n: unknown, s: string) => `Neue Bestellung Nr. ${n} bei ${s}`, total: "Betrag", button: "Bestellung ansehen" },
  es: { subject: (n: unknown, s: string) => `Nuevo pedido n.º ${n} en ${s}`, total: "Total", button: "Ver el pedido" },
  pt: { subject: (n: unknown, s: string) => `Novo pedido nº ${n} em ${s}`, total: "Total", button: "Ver o pedido" },
}

const layout = (title: string, body: string) =>
  `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto"><h2>${escapeHtml(title)}</h2>${body}</div>`

const button = (href: string, label: string) =>
  `<p><a href="${escapeHtml(href)}" style="display:inline-block;padding:10px 20px;background:#111827;color:#ffffff;text-decoration:none;border-radius:6px">${label}</a></p>`

export function platformEmail(
  template: string,
  data: Record<string, unknown> = {}
): { subject: string; html: string } | null {
  const t = TEXT[String(data.locale) as keyof typeof TEXT] ?? TEXT.en
  const store = String(data.store ?? "")

  if (template === "confirm-request") {
    const c = CONFIRM[String(data.locale) as keyof typeof CONFIRM] ?? CONFIRM.en
    const subject = c.subject(store)
    return {
      subject,
      html: layout(subject, `<p>${c.body}</p>${button(String(data.link), c.button)}`),
    }
  }
  if (template === "subscription-due" || template === "subscription-suspended") {
    const locale = String(data.locale) as keyof typeof SUBSCRIPTION
    const c = SUBSCRIPTION[locale] ?? SUBSCRIPTION.en
    const due = template === "subscription-due"
    const subject = due ? c.due(store) : c.off(store)
    const body = due
      ? `${c.dueBody} ${new Date(String(data.date)).toLocaleDateString(SUBSCRIPTION[locale] ? locale : "en")}.`
      : c.offBody
    return { subject, html: layout(subject, `<p>${escapeHtml(body)}</p>${button(String(data.link), c.button)}`) }
  }
  if (template === "payment-receipt" || template === "payment-refunded") {
    const locale = String(data.locale) as keyof typeof RECEIPT
    const c = RECEIPT[locale] ?? RECEIPT.en
    const amount = new Intl.NumberFormat(RECEIPT[locale] ? locale : "en", {
      style: "currency",
      currency: String(data.currency || "xof").toUpperCase(),
    }).format(Number(data.amount ?? 0))
    const title = template === "payment-receipt" ? c.receipt : c.refund
    const rows = [
      [c.number, data.receipt],
      [c.date, String(data.date ?? "").slice(0, 10)],
      [c.object, store],
      [c.amount, amount],
      [c.method, data.method === "transfer" ? c.transfer : data.method],
    ]
      .map(([label, value]) => `<p>${label} : <strong>${escapeHtml(value)}</strong></p>`)
      .join("")
    const issuer = data.issuer
      ? `<p style="white-space:pre-line">${escapeHtml(data.issuer)}</p>`
      : ""
    return {
      subject: `${title} ${data.receipt ?? ""}`.trim(),
      html: layout(title, `${issuer}${rows}<p style="font-size:12px">${c.note}</p>`),
    }
  }
  if (template === "payment-link") {
    const c = PAYMENT[String(data.locale) as keyof typeof PAYMENT] ?? PAYMENT.en
    const subject = c.subject(store)
    return {
      subject,
      html: layout(subject, `<p>${c.body}</p>${button(String(data.link), c.button)}`),
    }
  }
  if (template === "delivery-failed") {
    const subject = `Livraison en échec : ${store}`
    return { subject, html: layout(subject, `<p>${escapeHtml(data.reason)}</p>`) }
  }
  if (template === "merchant-order") {
    const o = ORDER[String(data.locale) as keyof typeof ORDER] ?? ORDER.en
    const subject = o.subject(data.number, store)
    const total = new Intl.NumberFormat(String(data.locale || "en"), {
      style: "currency",
      currency: String(data.currency || "eur").toUpperCase(),
    }).format(Number(data.total) || 0)
    return {
      subject,
      html: layout(subject, `<p>${o.total} : ${escapeHtml(total)}</p>${button(String(data.link), o.button)}`),
    }
  }
  if (template === "request-received") {
    const subject = t.received(store)
    return { subject, html: layout(subject, `<p>${t.receivedBody}</p>`) }
  }
  if (template === "merchant-access") {
    const subject = t.access(store)
    const link = (label: string, url: unknown) =>
      url ? `<p>${label} : <a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>` : ""
    return {
      subject,
      html: layout(
        subject,
        `<p>${t.accessBody(Number(data.hours))}</p>${button(String(data.link), t.accessButton)}${link(t.admin, data.admin_url)}${link(t.shop, data.shop_url)}`
      ),
    }
  }
  if (template === "admin-password-reset") {
    return {
      subject: t.reset,
      html: layout(t.reset, `${button(String(data.reset_url), t.resetButton)}<p>${t.resetBody}</p>`),
    }
  }
  return null
}
