import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deliveryState } from "../../utils/deliver-store"
import { backendUrl } from "../../utils/invite"
import { cleanToken, PAY_TEXT, payingClient } from "../../utils/pay-page"
import {
  bankDetails,
  fedapayEnabled,
  kkiapayEnabled,
  kkiapaySandbox,
  setupFee,
} from "../../utils/payments"
import { GATEWAYS } from "../../utils/gateways"
import { platformAmount, platformCurrency, platformGateways } from "../../utils/platform-payments"
import { ONLINE_SETUP } from "../../utils/setup-online"
import { pageLocale, publicPage } from "../../utils/public-page"
import { escapeHtml } from "../../modules/email/platform-emails"

// Safe inside a <script> block.
const js = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c")

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const t = PAY_TEXT[locale]
  const client = await payingClient(req, req.query.token)
  if (!client) return publicPage(res, 410, t.expired, "")
  if (deliveryState(client).paidAt) return publicPage(res, 200, t.title, `<p>${t.paid}</p>`)

  const token = cleanToken(req.query.token)
  const amount = platformAmount(setupFee(), locale)
  const local = platformCurrency() === "xof"
  const parts = [`<p><strong>${escapeHtml(client.name)}</strong> : ${escapeHtml(amount)}</p>`]

  if (local && fedapayEnabled()) {
    parts.push(
      `<form method="post" action="/pay/fedapay?lang=${locale}"><input type="hidden" name="token" value="${token}"><button>${t.fedapay}</button></form>`
    )
  }
  if (local && kkiapayEnabled()) {
    const options = {
      amount: setupFee(),
      key: process.env.KKIAPAY_PUBLIC_KEY,
      sandbox: kkiapaySandbox(),
      partnerId: client.id,
      data: client.id,
      email: client.contact_email,
    }
    parts.push(`<button id="kkiapay" type="button">${t.kkiapay}</button>
<form id="kk" method="post" action="${backendUrl()}/pay/kkiapay?lang=${locale}"><input type="hidden" name="token" value="${token}"><input type="hidden" name="transactionId"></form>
<script src="https://cdn.kkiapay.me/k.js"></script>
<script>
document.getElementById("kkiapay").onclick = function () { openKkiapayWidget(${js(options)}) }
addSuccessListener(function (response) {
  var form = document.getElementById("kk")
  form.transactionId.value = response.transactionId
  form.submit()
})
</script>`)
  }
  for (const id of platformGateways().filter((g) => ONLINE_SETUP.includes(g))) {
    parts.push(
      `<form method="post" action="/pay/online?lang=${locale}"><input type="hidden" name="token" value="${token}"><input type="hidden" name="gateway" value="${id}"><button>${GATEWAYS[id].label}</button></form>`
    )
  }
  if (bankDetails()) {
    parts.push(
      `<h2 style="font-size:16px">${t.transfer}</h2><p style="white-space:pre-line">${escapeHtml(bankDetails())}</p><p>${t.reference} : <strong>${escapeHtml(client.slug)}</strong></p><p>${t.manual}</p>`
    )
  }
  if (parts.length === 1) parts.push(`<p>${t.none}</p>`)
  publicPage(res, 200, t.title, parts.join(""))
}
