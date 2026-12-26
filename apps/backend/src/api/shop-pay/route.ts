import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { escapeHtml } from "../../modules/email/platform-emails"
import { backendUrl } from "../../utils/invite"
import { isPaid, payableOrder, resultUrl, settleOrder } from "../../utils/order-pay"
import { cleanToken, PAY_TEXT } from "../../utils/pay-page"
import { pageLocale, publicPage } from "../../utils/public-page"
import { paymentSettings } from "../../utils/shop-payments"
import { readThemeToken } from "../../utils/theme-token"

// The KKiaPay widget page for a buyer's order: KKiaPay has no redirect flow.

const PAY = { fr: "Payer", en: "Pay", de: "Bezahlen", es: "Pagar", pt: "Pagar" }

// Safe inside a <script> block.
const js = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c")

async function orderOf(req: MedusaRequest, raw: unknown) {
  const token = readThemeToken(cleanToken(raw), "order")
  return token ? payableOrder(req.scope, token.owner) : null
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const order = await orderOf(req, req.query.token)
  const attempt = order?.payment.attempts?.filter((a) => a.method === "kkiapay").pop()
  if (!order || !attempt) return publicPage(res, 410, PAY_TEXT[locale].expired, "")
  if (isPaid(order)) return res.redirect(303, resultUrl(order, locale))
  const { settings, keys } = await paymentSettings(req.scope, order.client.id)
  if (!keys.kkiapay) return publicPage(res, 410, PAY_TEXT[locale].expired, "")

  const amount = new Intl.NumberFormat(locale, { style: "currency", currency: "XOF" }).format(order.total)
  const options = {
    amount: Math.round(order.total),
    key: keys.kkiapay.public_key,
    sandbox: !!settings.online?.kkiapay?.sandbox,
    partnerId: attempt.reference,
    data: attempt.reference,
    email: order.email,
  }
  publicPage(
    res,
    200,
    escapeHtml(order.client.name),
    `<p><strong>${escapeHtml(amount)}</strong></p><button id="kkiapay" type="button">${PAY[locale]}</button>
<form id="kk" method="post" action="${backendUrl()}/shop-pay?lang=${locale}"><input type="hidden" name="token" value="${cleanToken(req.query.token)}"><input type="hidden" name="transactionId"></form>
<script src="https://cdn.kkiapay.me/k.js"></script>
<script>
document.getElementById("kkiapay").onclick = function () { openKkiapayWidget(${js(options)}) }
addSuccessListener(function (response) {
  var form = document.getElementById("kk")
  form.transactionId.value = response.transactionId
  form.submit()
})
</script>`
  )
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const body = (req.body ?? {}) as { token?: string; transactionId?: string }
  const order = await orderOf(req, body.token)
  if (!order) return publicPage(res, 410, PAY_TEXT[locale].expired, "")
  await settleOrder(req.scope, order.id, String(body.transactionId ?? ""))
  res.redirect(303, resultUrl(order, locale))
}
