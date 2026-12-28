import type { MedusaRequest } from "@medusajs/framework/http"
import { findClientById } from "./mark-paid"
import { readThemeToken } from "./theme-token"

export const PAY_TEXT = {
  fr: { title: "Frais de création", fedapay: "Payer avec FedaPay (carte ou mobile money)", kkiapay: "Payer avec KKiaPay (carte ou mobile money)", transfer: "Ou par virement", reference: "Référence à indiquer", manual: "La boutique est créée après réception du virement.", paid: "Paiement reçu. Votre boutique est en préparation ; vous recevrez vos accès par e-mail.", pending: "Paiement pas encore confirmé. Rechargez cette page dans un instant.", error: "Le paiement n'a pas pu démarrer. Réessayez.", none: "Aucun moyen de paiement n'est disponible. Contactez-nous.", expired: "Ce lien n'est plus valable." },
  en: { title: "Setup fee", fedapay: "Pay with FedaPay (card or mobile money)", kkiapay: "Pay with KKiaPay (card or mobile money)", transfer: "Or by bank transfer", reference: "Reference to quote", manual: "The store is created once the transfer arrives.", paid: "Payment received. Your store is being prepared; your access will arrive by email.", pending: "Payment not confirmed yet. Reload this page in a moment.", error: "The payment could not start. Please try again.", none: "No payment method is available. Contact us.", expired: "This link is no longer valid." },
  de: { title: "Einrichtungsgebühr", fedapay: "Mit FedaPay bezahlen (Karte oder Mobile Money)", kkiapay: "Mit KKiaPay bezahlen (Karte oder Mobile Money)", transfer: "Oder per Überweisung", reference: "Verwendungszweck", manual: "Der Shop wird nach Zahlungseingang erstellt.", paid: "Zahlung erhalten. Ihr Shop wird eingerichtet; die Zugangsdaten kommen per E-Mail.", pending: "Zahlung noch nicht bestätigt. Laden Sie die Seite gleich neu.", error: "Die Zahlung konnte nicht gestartet werden. Bitte erneut versuchen.", none: "Keine Zahlungsart verfügbar. Kontaktieren Sie uns.", expired: "Dieser Link ist nicht mehr gültig." },
  es: { title: "Gastos de creación", fedapay: "Pagar con FedaPay (tarjeta o dinero móvil)", kkiapay: "Pagar con KKiaPay (tarjeta o dinero móvil)", transfer: "O por transferencia", reference: "Referencia a indicar", manual: "La tienda se crea al recibir la transferencia.", paid: "Pago recibido. Estamos preparando su tienda; recibirá los accesos por correo.", pending: "Pago aún sin confirmar. Recargue la página en un momento.", error: "No se pudo iniciar el pago. Inténtelo de nuevo.", none: "No hay ningún medio de pago disponible. Contáctenos.", expired: "Este enlace ya no es válido." },
  pt: { title: "Taxa de criação", fedapay: "Pagar com FedaPay (cartão ou mobile money)", kkiapay: "Pagar com KKiaPay (cartão ou mobile money)", transfer: "Ou por transferência", reference: "Referência a informar", manual: "A loja é criada após o recebimento da transferência.", paid: "Pagamento recebido. Sua loja está sendo preparada; os acessos chegarão por e-mail.", pending: "Pagamento ainda não confirmado. Recarregue a página em instantes.", error: "Não foi possível iniciar o pagamento. Tente novamente.", none: "Nenhum meio de pagamento disponível. Fale conosco.", expired: "Este link não é mais válido." },
}

export const cleanToken = (raw: unknown) =>
  typeof raw === "string" ? raw.replace(/[^\w.-]/g, "") : ""

/** The store a payment link belongs to, if the link is still valid. */
export async function payingClient(req: MedusaRequest, raw: unknown) {
  const token = readThemeToken(cleanToken(raw), "pay")
  if (!token) return null
  const client = await findClientById(req.scope, token.owner)
  return client && client.status !== "rejected" ? client : null
}
