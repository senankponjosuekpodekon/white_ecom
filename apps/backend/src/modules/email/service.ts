import {
  AbstractNotificationProviderService,
  MedusaError,
} from "@medusajs/framework/utils"
import type {
  ProviderSendNotificationDTO,
  ProviderSendNotificationResultsDTO,
} from "@medusajs/framework/types"
import type { Logger } from "@medusajs/framework/types"
import { orderText } from "./order-emails"
import { escapeHtml, platformEmail } from "./platform-emails"
import { RETURN_TEMPLATES, returnEmail } from "./return-emails"

type Options = {
  apiKey?: string
  from?: string
  storeName?: string
}

type OrderItem = { title?: string; quantity?: number; unit_price?: number }

function money(amount: number | undefined, currency: string, locale = "fr"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount ?? 0)
}

function orderPlacedHtml(
  data: Record<string, unknown> | undefined,
  storeName: string
): string {
  const order = (data?.order ?? {}) as {
    display_id?: number | string
    email?: string
    total?: number
    currency_code?: string
    items?: OrderItem[]
    tax?: { rate: number; name: string }
    url?: string
    locale?: string
  }
  const t = orderText(order.locale)
  const locale = order.locale ?? "fr"
  const currency = order.currency_code ?? "eur"
  const rows = (order.items ?? [])
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${escapeHtml(i.title ?? "")} × ${i.quantity ?? 1}</td>` +
        `<td style="padding:6px 0;text-align:right">${money(i.unit_price, currency, locale)}</td></tr>`
    )
    .join("")

  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
      <h2 style="margin-bottom:4px">${storeName}</h2>
      <h3>${t.thanks}</h3>
      <p>${t.order} <strong>#${order.display_id ?? ""}</strong> ${t.confirmed}</p>
      <table style="width:100%;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb">${rows}</table>
      <p style="text-align:right;font-weight:bold">${t.total} : ${money(order.total, currency, locale)}</p>
      ${order.tax ? `<p style="text-align:right;font-size:13px">${t.includes} ${escapeHtml(order.tax.name)} ${order.tax.rate} % : ${money(((order.total ?? 0) * order.tax.rate) / (100 + order.tax.rate), currency, locale)}</p>` : ""}
      ${order.url ? `<p><a href="${escapeHtml(order.url)}">${t.view}</a></p>` : ""}
      <p style="color:#6b7280;font-size:13px">${t.next}</p>
    </div>`
}

function buildEmail(
  template: string,
  data: Record<string, unknown> | undefined,
  storeName: string
): { subject: string; html: string } {
  const platform = platformEmail(template, data)
  if (platform) return platform
  if (RETURN_TEMPLATES.includes(template)) return returnEmail(template, data ?? {})
  const order = (data?.order ?? {}) as { display_id?: number | string; locale?: string }
  const t = orderText(order.locale ?? data?.locale)
  switch (template) {
    case "order-placed":
      return {
        subject: `${storeName} — ${t.subject} #${order.display_id ?? ""}`.trim(),
        html: orderPlacedHtml(data, storeName),
      }
    case "password-reset": {
      const resetUrl = (data?.reset_url as string | undefined) ?? ""
      return {
        subject: `${storeName} — ${t.reset}`.trim(),
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
          <h2 style="margin-bottom:4px">${storeName}</h2>
          <p>${t.asked}</p>
          <p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:10px 20px;background:#111827;color:#ffffff;text-decoration:none;border-radius:6px">${t.choose}</a></p>
          <p style="color:#6b7280;font-size:13px">${t.ignore}</p>
        </div>`,
      }
    }
    case "order-shipped": {
      const trackingNumber = data?.tracking as string | undefined
      const trackingUrl = data?.tracking_url as string | undefined
      const trackingHtml = trackingNumber
        ? `<p>${t.tracking} : <strong>${escapeHtml(trackingNumber)}</strong>${
            trackingUrl ? ` — <a href="${escapeHtml(trackingUrl)}">${t.follow}</a>` : ""
          }</p>`
        : ""
      return {
        subject: `${storeName} — ${t.order} #${order.display_id ?? ""} ${t.shipped}`.trim(),
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
          <h2 style="margin-bottom:4px">${storeName}</h2>
          <p>${t.good} (#${order.display_id ?? ""})</p>
          ${trackingHtml}
        </div>`,
      }
    }
    case "client-request": {
      const client = (data?.client ?? {}) as {
        slug?: string
        name?: string
        email?: string
        domain?: string
        niche?: string
        description?: string
      }
      const row = (label: string, value?: string) =>
        value
          ? `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">${label}</td><td>${escapeHtml(value)}</td></tr>`
          : ""
      const adminUrl = process.env.ADMIN_URL ?? ""
      return {
        subject: `Nouvelle demande de boutique : ${client.name ?? client.slug ?? ""}`.trim(),
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
          <h2 style="margin-bottom:4px">${storeName}</h2>
          <h3>Nouvelle demande de boutique</h3>
          <table style="border-collapse:collapse">
            ${row("Nom", client.name)}
            ${row("Slug", client.slug)}
            ${row("Email", client.email)}
            ${row("Domaine", client.domain)}
            ${row("Niche", client.niche)}
            ${row("Description", client.description)}
          </table>
          ${adminUrl ? `<p><a href="${adminUrl}" style="display:inline-block;padding:10px 20px;background:#111827;color:#ffffff;text-decoration:none;border-radius:6px">Voir dans l'admin</a></p>` : ""}
        </div>`,
      }
    }
    default:
      return {
        subject: `${storeName} — Notification`.trim(),
        html: `<div style="font-family:Arial,sans-serif"><pre>${JSON.stringify(data ?? {}, null, 2)}</pre></div>`,
      }
  }
}

class EmailNotificationService extends AbstractNotificationProviderService {
  static identifier = "email-notification"
  protected logger_: Logger
  protected options_: Options

  constructor({ logger }: { logger: Logger }, options: Options) {
    super()
    this.logger_ = logger
    this.options_ = options
  }

  async send(
    notification: ProviderSendNotificationDTO
  ): Promise<ProviderSendNotificationResultsDTO> {
    const storeName = this.options_.storeName ?? process.env.STORE_NAME ?? "White Shop"
    const { subject, html } = buildEmail(
      notification.template,
      notification.data as Record<string, unknown> | undefined,
      storeName
    )

    if (!this.options_.apiKey) {
      this.logger_.info(
        `[email] RESEND_API_KEY absent — email non envoyé. to=${notification.to} subject="${subject}"`
      )
      return {}
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.options_.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.options_.from ?? `${storeName} <orders@resend.dev>`,
        to: notification.to,
        subject,
        html,
      }),
    })

    if (!res.ok) {
      const body = await res.text().catch(() => "")
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Resend API error ${res.status}: ${body}`
      )
    }

    const json = (await res.json()) as { id?: string }
    return { id: json.id }
  }
}

export default EmailNotificationService
