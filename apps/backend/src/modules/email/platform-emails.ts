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
    accessBody: (h: number) => `Wählen Sie Ihr Passwort, um Ihre Verwaltung zu öffnen. Der Link gilt ${h} Stunden und nur einmal.`,
    accessButton: "Passwort wählen",
    admin: "Ihre Verwaltung",
    shop: "Ihr Shop",
    reset: "Passwort zurücksetzen",
    resetBody: "Der Link gilt 15 Minuten. Falls Sie ihn nicht angefordert haben, ignorieren Sie diese E-Mail.",
    resetButton: "Neues Passwort wählen",
  },
  es: {
    received: (s: string) => `Hemos recibido su solicitud para ${s}`,
    receivedBody: "Gracias. Nuestro equipo la revisa y prepara su tienda. Recibirá sus accesos por correo.",
    access: (s: string) => `Su tienda ${s} está lista`,
    accessBody: (h: number) => `Elija su contraseña para abrir su panel. Este enlace vale ${h} horas y solo se usa una vez.`,
    accessButton: "Elegir mi contraseña",
    admin: "Su panel",
    shop: "Su tienda",
    reset: "Restablecer su contraseña",
    resetBody: "Este enlace vale 15 minutos. Si no lo ha pedido, ignore este correo.",
    resetButton: "Elegir una nueva contraseña",
  },
  pt: {
    received: (s: string) => `Recebemos seu pedido para ${s}`,
    receivedBody: "Obrigado. Nossa equipe está analisando e preparando sua loja. Você receberá seus acessos por e-mail.",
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
