import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { MobileMenu } from "./MobileMenu";
import { CurrencySwitcher } from "./CurrencySwitcher";
import type { Locale } from "@/i18n";

export async function Header({
  name,
  logoUrl,
  locale,
  availableLocales,
  navItems,
  currency,
  currencies,
}: {
  currency: string;
  currencies: string[];
  name: string;
  logoUrl?: string;
  locale: Locale;
  availableLocales?: string[];
  navItems?: Array<{ label: string; href: string }>;
}) {
  const t = await getTranslations({ locale, namespace: "nav" });
  const customItems = (navItems ?? []).filter(
    (item) => item?.label && item?.href
  );

  const links = [
    ...(customItems.length > 0
      ? customItems
      : [{ href: `/${locale}/products`, label: t("products") }]),
    ...(["wishlist", "cart", "account", "login"] as const).map((key) => ({
      href: `/${locale}/${key}`,
      label: t(key),
    })),
  ];
  const linkClass =
    "text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-primary)] transition-colors duration-200";

  return (
    <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link
            href={`/${locale}`}
            className="flex min-w-0 items-center gap-3 text-xl font-bold text-[var(--color-foreground)] transition-transform duration-200 hover:scale-[1.02]"
          >
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={name}
                width={128}
                height={32}
                className="h-8 w-auto object-contain"
              />
            ) : (
              <span className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-[var(--color-primary)] text-white text-sm font-bold">
                {name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="truncate">{name}</span>
          </Link>
          <div className="flex items-center gap-4">
            <nav className="hidden md:flex gap-6">
              {links.map((item) => (
                <Link key={item.href} href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <CurrencySwitcher current={currency} currencies={currencies} />
            <LocaleSwitcher
              locale={locale}
              locales={availableLocales ?? [locale]}
            />
            <MobileMenu label={t("menu")} links={links} />
          </div>
        </div>
      </div>
    </header>
  );
}
