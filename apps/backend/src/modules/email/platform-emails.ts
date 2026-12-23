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
