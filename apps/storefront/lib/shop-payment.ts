import { medusaClient } from "./medusa-client";

export type OrderPayment = {
  paid: boolean;
  method: string | null;
  instructions: string;
  methods: string[];
};

/** The store's own payment methods; null keeps Medusa's providers. */
export async function getPaymentMethods(currency: string): Promise<string[] | null> {
  try {
    const { methods } = await medusaClient.client.fetch<{ methods: string[] | null }>(
      `/store/payment-methods?currency=${currency}`,
      { cache: "no-store" }
    );
    return methods;
  } catch {
    return null;
  }
}

export async function getOrderPayment(orderId: string): Promise<OrderPayment | null> {
  try {
    return await medusaClient.client.fetch<OrderPayment>(
      `/store/orders/${encodeURIComponent(orderId)}/pay`,
      { cache: "no-store" }
    );
  } catch {
    return null;
  }
}

/** The provider's page to send the buyer to, "" when nothing is to be paid online. */
export async function startPayment(
  orderId: string,
  method: string,
  locale: string
): Promise<string | null> {
  try {
    const { url } = await medusaClient.client.fetch<{ url?: string }>(
      `/store/orders/${encodeURIComponent(orderId)}/pay`,
      { method: "POST", body: { method, locale } }
    );
    return url ?? "";
  } catch {
    return null;
  }
}
