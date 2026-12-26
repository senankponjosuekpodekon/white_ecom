import { unstable_noStore } from "next/cache";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { locales, defaultLocale, type Locale } from "@/i18n";
import { getOrder } from "@/lib/order";
import type { AnalyticsItem } from "@/lib/analytics";
import { AnalyticsPurchase } from "@/components/AnalyticsPurchase";
import { getOrderPayment } from "@/lib/shop-payment";
import { payOrderAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function CheckoutResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    order_id?: string;
    payment_intent_client_secret?: string;
    error?: string;
  }>;
}) {
  unstable_noStore();
  const { locale: raw } = await params;
  const locale = locales.includes(raw as Locale) ? (raw as Locale) : defaultLocale;
  const t = await getTranslations({ locale, namespace: "checkout" });
  const { order_id, payment_intent_client_secret, error } = await searchParams;

  const [order, payment] = order_id
    ? await Promise.all([getOrder(order_id), getOrderPayment(order_id)])
    : [null, null];
  const online = payment?.methods.filter((m) => m !== "cod" && m !== "transfer") ?? [];

  const purchaseItems: AnalyticsItem[] | undefined = order
    ? order.items.map((item) => ({
        item_id: item.variant.id,
        item_name: item.title,
        item_variant: item.variant.title,
        price: item.unit_price,
        quantity: item.quantity,
        currency: order.currency_code.toUpperCase(),
      }))
    : undefined;

  return (
    <main className="min-h-screen p-8">
      {order && purchaseItems && (
        <AnalyticsPurchase
          orderId={order.id}
          value={order.total}
          currency={order.currency_code.toUpperCase()}
          items={purchaseItems}
        />
      )}
      <div className="max-w-xl mx-auto text-center">
        <h1 className="text-3xl font-bold mb-4">{t("title")}</h1>

        {order_id ? (
          <div className="space-y-4">
            <p className="text-green-700">
              {t("orderNumber")} : {order_id}
            </p>
            {error && <p className="text-sm text-red-600">{t("paymentError")}</p>}
            {payment?.paid && <p className="text-[var(--color-foreground)]">{t("paidThanks")}</p>}
            {payment && !payment.paid && payment.method !== "cod" && (
              <div className="space-y-3">
                <p className="text-[var(--color-foreground)]">{t("awaitingPayment")}</p>
                {payment.instructions && (
                  <div className="rounded-lg border border-[var(--color-border)] p-4 text-left">
                    <h2 className="font-semibold mb-1">{t("paymentInstructions")}</h2>
                    <p className="whitespace-pre-line text-sm">{payment.instructions}</p>
                  </div>
                )}
                {online.map((method) => (
                  <form key={method} action={payOrderAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="order_id" value={order_id} />
                    <input type="hidden" name="method" value={method} />
                    <button type="submit" className="w-full btn-primary">
                      {t("payNow")} : {t(`method_${method}`)}
                    </button>
                  </form>
                ))}
              </div>
            )}
            <Link
              href={`/${locale}/products`}
              className="inline-block px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
            >
              {t("continueShopping")}
            </Link>
          </div>
        ) : payment_intent_client_secret ? (
          <p className="text-gray-700">{t("processing")}</p>
        ) : (
          <p className="text-red-600">{t("paymentFailed")}</p>
        )}
      </div>
    </main>
  );
}
