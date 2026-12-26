import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { deliveryState, updateDelivery } from "../../../utils/deliver-store"
import { backendUrl } from "../../../utils/invite"
import { cleanToken, PAY_TEXT, payingClient } from "../../../utils/pay-page"
import { createFedapayPayment, fedapayEnabled, setupFee } from "../../../utils/payments"
import { pageLocale, publicPage } from "../../../utils/public-page"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const locale = pageLocale(req)
  const t = PAY_TEXT[locale]
  const raw = (req.body as { token?: string })?.token
  const client = await payingClient(req, raw)
  if (!client || !fedapayEnabled()) return publicPage(res, 410, t.expired, "")
  const back = `${backendUrl()}/pay?token=${cleanToken(raw)}&lang=${locale}`
  if (deliveryState(client).paidAt) return res.redirect(303, back)

  try {
    const payment = await createFedapayPayment({
      amount: setupFee(),
      description: `Boutique ${client.slug}`,
      callbackUrl: `${backendUrl()}/pay/return?token=${cleanToken(raw)}&lang=${locale}`,
      email: client.contact_email!,
      clientId: client.id,
    })
    // Kept so that the payment is found again even if the buyer never returns.
    await updateDelivery(req.scope, client.id, {
      fedapay: [...(deliveryState(client).fedapay ?? []), payment.transactionId].slice(-10),
    })
    res.redirect(303, payment.url)
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`[payment] fedapay ${client.slug}: ${(error as Error).message}`)
    publicPage(res, 502, t.error, `<a class="b" href="${back}">${t.title}</a>`)
  }
}
