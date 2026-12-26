import { getTranslations } from "next-intl/server";
import type { StoreConfig } from "@/lib/get-store-config";

/** Who is selling: shown only with the details the merchant actually gave. */
export async function SellerIdentity({
  seller,
  locale,
}: {
  seller: NonNullable<StoreConfig["seller"]>;
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: "seller" });
  const rows = [
    [t("name"), seller.name],
    [t("registration"), seller.registrationNumber],
    [t("address"), seller.address],
    [t("contact"), [seller.email, seller.phone].filter(Boolean).join(" · ")],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <section
      aria-label={t("title")}
      className="border-t border-[var(--color-border)] px-4 py-6"
    >
      <h2 className="mx-auto max-w-7xl text-sm font-semibold text-[var(--color-foreground)]">
        {t("title")}
      </h2>
      <dl className="mx-auto mt-2 grid max-w-7xl gap-x-8 gap-y-1 text-sm text-[var(--color-muted)] sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="break-words">
            <dt className="inline font-medium">{label} : </dt>
            <dd className="inline">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
