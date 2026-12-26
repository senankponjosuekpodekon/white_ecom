import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { defaultLocale, isValidLocale } from "@/i18n";
import { isPlatformStorefront } from "@/lib/platform";

export const dynamic = "force-dynamic";

const CHECK = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 mt-0.5">
    <circle cx="12" cy="12" r="12" fill="var(--color-primary)" opacity="0.12" />
    <path d="M8 12.5l2.5 2.5L16 9.5" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default async function OfferPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  if (!(await isPlatformStorefront())) {
    notFound();
  }
  const { locale: raw } = await params;
  const locale = isValidLocale(raw) ? raw : defaultLocale;
  const t = await getTranslations({ locale, namespace: "landing" });

  const benefits = t.raw("benefits.items") as Array<{ title: string; text: string }>;
  const steps = t.raw("steps.items") as Array<{ title: string; text: string }>;
  const included = t.raw("included.items") as string[];
  const testimonials = t.raw("testimonials.items") as Array<{ quote: string; name: string; role: string }>;
  const faq = t.raw("faq.items") as Array<{ q: string; a: string }>;
  const stats = t.raw("hero.stats") as Array<{ value: string; label: string }>;

  return (
    <main className="min-h-screen bg-[var(--color-surface)] text-[var(--color-foreground)]">
      {/* Hero */}
      <section className="section-gradient relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
          <span className="inline-block mb-6 px-4 py-1.5 rounded-full text-sm font-medium border border-[var(--color-border)] bg-white/60 text-[var(--color-primary)]">
            {t("hero.badge")}
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold leading-tight mb-6">
            {t("hero.title")}
            <span className="block text-[var(--color-primary)]">{t("hero.titleAccent")}</span>
          </h1>
          <p className="text-lg sm:text-xl text-[var(--color-muted)] max-w-2xl mx-auto mb-10">
            {t("hero.subtitle")}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href={`/${locale}/sell`} className="btn-primary text-lg px-8 py-4">
              {t("hero.cta")}
            </Link>
            <Link href={`/${locale}/products`} className="btn-secondary text-lg px-8 py-4">
              {t("hero.ctaSecondary")}
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto mt-16">
            {stats.map((s) => (
              <div key={s.label}>
                <p className="text-3xl sm:text-4xl font-bold text-[var(--color-primary)]">{s.value}</p>
                <p className="text-sm text-[var(--color-muted)] mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl sm:text-4xl font-heading font-bold text-center mb-4">{t("benefits.title")}</h2>
        <p className="text-center text-[var(--color-muted)] max-w-2xl mx-auto mb-12">{t("benefits.subtitle")}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {benefits.map((b) => (
            <div key={b.title} className="card-design p-6">
              <h3 className="font-heading font-semibold text-lg mb-2">{b.title}</h3>
              <p className="text-sm text-[var(--color-muted)]">{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="bg-[var(--color-secondary)] text-white py-20">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl sm:text-4xl font-heading font-bold text-center mb-14">{t("steps.title")}</h2>
          <div className="grid sm:grid-cols-3 gap-10">
            {steps.map((s, i) => (
              <div key={s.title} className="text-center">
                <div className="w-14 h-14 rounded-full bg-[var(--color-primary)] text-white text-2xl font-bold flex items-center justify-center mx-auto mb-5">
                  {i + 1}
                </div>
                <h3 className="font-heading font-semibold text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-gray-300">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Included */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl font-heading font-bold mb-4">{t("included.title")}</h2>
            <p className="text-[var(--color-muted)] mb-8">{t("included.subtitle")}</p>
            <ul className="space-y-3">
              {included.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  {CHECK}
                  <span className="text-sm">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card-design p-8 text-center">
            <p className="text-sm font-medium text-[var(--color-primary)] uppercase tracking-wide mb-2">{t("pricing.tag")}</p>
            <p className="text-4xl font-bold mb-2">{t("pricing.price")}</p>
            <p className="text-sm text-[var(--color-muted)] mb-6">{t("pricing.note")}</p>
            <ul className="text-left space-y-2 mb-8 text-sm">
              {(t.raw("pricing.points") as string[]).map((p) => (
                <li key={p} className="flex items-start gap-3">
                  {CHECK}
                  <span>{p}</span>
                </li>
              ))}
            </ul>
            <Link href={`/${locale}/sell`} className="btn-primary w-full">{t("pricing.cta")}</Link>
          </div>
        </div>
      </section>

      {/* Testimonials: only shown when there are some */}
      {testimonials.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 pb-20">
          <h2 className="text-3xl sm:text-4xl font-heading font-bold text-center mb-12">{t("testimonials.title")}</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {testimonials.map((item) => (
              <figure key={item.name} className="card-design p-6">
                <blockquote className="text-sm text-[var(--color-muted)] mb-4">« {item.quote} »</blockquote>
                <figcaption>
                  <p className="font-semibold text-sm">{item.name}</p>
                  <p className="text-xs text-[var(--color-muted)]">{item.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-6 pb-20">
        <h2 className="text-3xl sm:text-4xl font-heading font-bold text-center mb-12">{t("faq.title")}</h2>
        <div className="space-y-4">
          {faq.map((f) => (
            <details key={f.q} className="card-design p-5 group">
              <summary className="font-medium cursor-pointer list-none flex items-center justify-between">
                {f.q}
                <span className="text-[var(--color-primary)] transition-transform group-open:rotate-45 text-xl leading-none">+</span>
              </summary>
              <p className="text-sm text-[var(--color-muted)] mt-3">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="section-gradient">
        <div className="max-w-3xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl sm:text-4xl font-heading font-bold mb-4">{t("finalCta.title")}</h2>
          <p className="text-[var(--color-muted)] mb-8">{t("finalCta.subtitle")}</p>
          <Link href={`/${locale}/sell`} className="btn-primary text-lg px-10 py-4">
            {t("finalCta.cta")}
          </Link>
        </div>
      </section>
    </main>
  );
}
