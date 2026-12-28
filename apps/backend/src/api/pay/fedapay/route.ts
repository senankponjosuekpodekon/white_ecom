import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { deliveryState, updateDelivery } from "../../../utils/deliver-store"
import { backendUrl } from "../../../utils/invite"
import { cleanToken, PAY_TEXT, payingClient } from "../../../utils/pay-page"
import {
  createFedapayPayment,
  fedapayEnabled,
  fedapayPaymentUrl,
  inspectFedapay,
  setupFee,
} from "../../../utils/payments"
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
    const locking = req.scope.resolve(Modules.LOCKING) as {
      execute?: (key: string, work: () => Promise<void>) => Promise<void>
    }
    let redirectUrl: string | undefined
    const openCheckout = async () => {
      const fresh = (await payingClient(req, raw)) ?? client
      const state = deliveryState(fresh)
      if (state.paidAt) {
        redirectUrl = back
        return
      }
      const known = state.fedapayAttempts?.length
        ? state.fedapayAttempts
        : (state.fedapay ?? []).map((id) => ({ id, amount: setupFee(), currency: "xof" }))
      const finalStatuses = new Set(["declined", "canceled", "cancelled", "expired", "refunded"])
      for (const attempt of [...known].reverse()) {
        const transaction = await inspectFedapay(attempt.id).catch(() => null)
        if (!transaction) continue
        if (["approved", "transferred"].includes(transaction.status ?? "")) {
          redirectUrl = back
          return
        }
        if (!finalStatuses.has(transaction.status ?? "pending")) {
          redirectUrl = await fedapayPaymentUrl(attempt.id)
          return
        }
      }

      const amount = setupFee()
      const payment = await createFedapayPayment({
        amount,
        description: `Boutique ${client.slug}`,
        callbackUrl: `${backendUrl()}/pay/return?token=${cleanToken(raw)}&lang=${locale}`,
        email: client.contact_email!,
        clientId: client.id,
      })
      // Kept so that the payment is found again even if the buyer never returns.
      await updateDelivery(req.scope, client.id, {
        fedapay: [...(state.fedapay ?? []), payment.transactionId].slice(-10),
        fedapayAttempts: [
          ...known.filter((attempt) => attempt.id !== payment.transactionId),
          { id: payment.transactionId, amount, currency: "xof" },
        ].slice(-10),
      })
      redirectUrl = payment.url
    }
    if (locking.execute) {
      await locking.execute(`setup-fee-checkout:${client.id}`, openCheckout)
    } else {
      await openCheckout()
    }
    res.redirect(303, redirectUrl ?? back)
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`[payment] fedapay ${client.slug}: ${(error as Error).message}`)
    publicPage(res, 502, t.error, `<a class="b" href="${back}">${t.title}</a>`)
  }
}
