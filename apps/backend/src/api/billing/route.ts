import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { escapeHtml } from "../../modules/email/platform-emails"
import { billingOf, settleSubscription, subscriptionFee } from "../../utils/billing"
import { BILLING_TEXT } from "../../utils/billing-page"
import { GATEWAYS } from "../../utils/gateways"
import { findClientById } from "../../utils/mark-paid"
import { cleanToken, PAY_TEXT } from "../../utils/pay-page"
import { bankDetails } from "../../utils/payments"
import { platformAmount, platformGateways } from "../../utils/platform-payments"
import { pageLocale, publicPage } from "../../utils/public-page"
import { readThemeToken } from "../../utils/theme-token"

async function billed(req: MedusaRequest, raw: unknown) {
  const token = readThemeToken(cleanToken(raw), "billing")
  const client = token ? await findClientById(req.scope, token.owner) : null
  return client && client.status !== "rejected" ? client : null
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const t = BILLING_TEXT[locale]
  const client = await billed(req, req.query.token)
  if (!client || !subscriptionFee()) return publicPage(res, 410, PAY_TEXT[locale].expired, "")

  const token = cleanToken(req.query.token)
  const billing = await billingOf(req.scope, client.id)
  const parts = [
    `<p><strong>${escapeHtml(client.name)}</strong> : ${escapeHtml(platformAmount(subscriptionFee(), locale))} ${t.month}</p>`,
  ]
  if (billing.suspended) parts.push(`<p>${t.suspended}</p>`)
  else if (billing.paidUntil) {
    parts.push(`<p>${t.until} ${new Date(billing.paidUntil).toLocaleDateString(locale)}</p>`)
  }
  // Widget-only providers cannot be recovered server-side if the browser closes.
  const gateways = platformGateways().filter((id) => GATEWAYS[id].create)
  for (const id of gateways) {
    parts.push(
      `<form method="post" action="/billing/checkout?lang=${locale}"><input type="hidden" name="token" value="${token}"><input type="hidden" name="gateway" value="${id}"><button>${t.pay} ${GATEWAYS[id].label}</button></form>`
    )
  }
  if (bankDetails()) {
    parts.push(
      `<h2 style="font-size:16px">${t.transfer}</h2><p style="white-space:pre-line">${escapeHtml(bankDetails())}</p><p>${t.reference} : <strong>${escapeHtml(client.slug)}</strong></p>`
    )
  }
  if (!gateways.length && !bankDetails()) parts.push(`<p>${t.none}</p>`)
  publicPage(res, 200, t.title, parts.join(""))
}

/** The KKiaPay widget reports its transaction here. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const t = BILLING_TEXT[locale]
  const body = (req.body ?? {}) as { token?: string; transactionId?: string }
  const client = await billed(req, body.token)
  if (!client) return publicPage(res, 410, PAY_TEXT[locale].expired, "")
  const paid = await settleSubscription(req.scope, client.id, String(body.transactionId ?? ""))
  publicPage(res, 200, t.title, `<p>${paid ? t.paid : t.pending}</p>`)
}
