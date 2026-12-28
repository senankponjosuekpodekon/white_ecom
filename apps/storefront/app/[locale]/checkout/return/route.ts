import { NextResponse, type NextRequest } from "next/server";
import { medusaClient } from "@/lib/medusa-client";
import { locales, defaultLocale } from "@/i18n";

const CART_COOKIE = "cartId";

// Stripe sends the customer back here. The cart is completed now; if the
// webhook got there first, Medusa returns the same order.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> }
) {
  const { locale: raw } = await params;
  const locale = locales.includes(raw) ? raw : defaultLocale;
  const to = (path: string) =>
    NextResponse.redirect(new URL(`/${locale}${path}`, request.url));

  const status = request.nextUrl.searchParams.get("redirect_status");
  const cartId = request.cookies.get(CART_COOKIE)?.value;

  if (status === "failed") {
    return to("/checkout?step=payment&error=payment");
  }
  if (!cartId) {
    return to("/cart");
  }

  try {
    const result = await medusaClient.client.fetch<{ order?: { id: string } }>(
      `/store/carts/${cartId}/complete`,
      { method: "POST" }
    );
    if (result.order?.id) {
      const response = to(`/checkout/result?order_id=${result.order.id}`);
      response.cookies.delete(CART_COOKIE);
      return response;
    }
  } catch (error) {
    console.error("[checkout/return] cart completion failed:", error);
  }
  // Not completed yet (delayed payment method, or an error): the webhook
  // remains the source of truth, so never invite the customer to pay again.
  return to("/checkout/result?payment_intent_client_secret=pending");
}
