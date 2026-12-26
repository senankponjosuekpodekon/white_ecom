"use client"

import { useEffect, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { medusaClient } from "@/lib/medusa-client"
import {
  COUNTRY_CODES,
  CURRENCY_CODES,
  countryOptions,
  currencyFor,
} from "@/lib/countries"

const toSlug = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)

export function OnboardingForm() {
  const t = useTranslations("onboarding")
  const locale = useLocale()
  const [slugEdited, setSlugEdited] = useState(false)
  const [form, setForm] = useState({
    country: "",
    currency: "",
    languages: [] as string[],
    currencies: [] as string[],
    rates: {} as Record<string, string>,
    taxRate: "",
    taxName: "",
    taxRates: "",
    language: ["fr", "en", "de", "es", "pt"].includes(locale) ? locale : "en",
    internationalFee: "",
    deliveryFee: "",
    international: false,
    phone: "",
    logoUrl: "",
    color: "",
    legalName: "",
    address: "",
    registrationNumber: "",
    name: "",
    slug: "",
    email: "",
    domain: "",
    niche: "",
    productType: "",
    description: "",
  })

  const LANGUAGES = [
    ["fr", "Français"],
    ["en", "English"],
    ["de", "Deutsch"],
    ["es", "Español"],
    ["pt", "Português"],
  ]
  const NICHES = [
    "fashion",
    "beauty",
    "electronics",
    "home",
    "food",
    "sports",
    "kids",
    "jewelry",
    "art",
    "other",
  ]
  const PRODUCT_TYPES = ["physical", "digital", "services", "dropshipping", "mixed"]
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [needsConfirm, setNeedsConfirm] = useState(false)
  const [prices, setPrices] = useState({ setup_fee: 0, subscription_fee: 0, currency: "xof" })
  const setupFee = prices.setup_fee

  useEffect(() => {
    medusaClient.client
      .fetch<typeof prices>("/store/onboarding")
      .then(setPrices)
      .catch(() => {})
  }, [])

  const money = (amount: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: prices.currency.toUpperCase(),
    }).format(amount)

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target
    if (name === "slug") setSlugEdited(value !== "")
    const next =
      e.target instanceof HTMLInputElement && e.target.type === "checkbox"
        ? e.target.checked
        : name === "slug"
          ? value.toLowerCase()
          : value
    setForm((prev) => ({
      ...prev,
      [name]: next,
      ...(name === "name" && !slugEdited ? { slug: toSlug(value) } : {}),
      ...(name === "country" ? { currency: currencyFor(value) } : {}),
    }))
  }

  const toggle = (field: "languages" | "currencies", value: string) =>
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value],
    }))

  // The CFA francs are pegged to the euro: no rate to type between them.
  const pegged = ["eur", "xof", "xaf"]
  const needsRate = (code: string) =>
    !(pegged.includes(code) && pegged.includes(form.currency))
  const extraCurrencies = form.currencies.filter((c) => c !== form.currency)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const result = await medusaClient.client.fetch<{ confirm?: boolean }>("/store/onboarding", {
        method: "POST",
        body: {
          name: form.name,
          slug: form.slug,
          email: form.email,
          domain: form.domain || undefined,
          niche: form.niche || undefined,
          business_model: form.productType || undefined,
          description: form.description || undefined,
          locale: form.language,
          languages: form.languages,
          currencies: extraCurrencies,
          rates: Object.fromEntries(
            extraCurrencies
              .filter((c) => needsRate(c) && Number(form.rates[c]) > 0)
              .map((c) => [c, Number(form.rates[c])])
          ),
          tax_rate: form.taxRate === "" ? undefined : Number(form.taxRate),
          tax_name: form.taxName || undefined,
          tax_rates: form.taxRates || undefined,
          international_fee:
            form.international && form.internationalFee !== ""
              ? Number(form.internationalFee)
              : undefined,
          country: form.country || undefined,
          currency: form.currency || undefined,
          delivery_fee:
            form.deliveryFee === "" ? undefined : Number(form.deliveryFee),
          international: form.international,
          phone: form.phone || undefined,
          logo_url: form.logoUrl || undefined,
          primary_color: form.color || undefined,
          legal_name: form.legalName || undefined,
          address: form.address || undefined,
          registration_number: form.registrationNumber || undefined,
        },
      })
      setNeedsConfirm(result.confirm === true)
      setSent(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : ""
      setError(message.includes("already taken") ? t("errorTaken") : t("error"))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="max-w-md mx-auto p-8 section-gradient min-h-screen">
        <h1 className="text-2xl font-heading font-bold mb-4 text-[var(--color-foreground)]">
          {t("successTitle")}
        </h1>
        <p className="text-[var(--color-muted)]">
          {t(needsConfirm ? (setupFee > 0 ? "confirmPayText" : "confirmText") : "successText")}
        </p>
      </div>
    )
  }

  const inputClass =
    "w-full p-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)]"
  const labelClass =
    "block text-sm font-medium mb-1 text-[var(--color-foreground)]"

  return (
    <div className="max-w-md mx-auto p-8 section-gradient min-h-screen">
      <h1 className="text-2xl font-heading font-bold mb-2 text-[var(--color-foreground)]">
        {t("title")}
      </h1>
      <p className="text-sm text-[var(--color-muted)] mb-6">{t("subtitle")}</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="ob-name" className={labelClass}>
            {t("name")}
          </label>
          <input
            id="ob-name"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            placeholder={t("namePlaceholder")}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ob-slug" className={labelClass}>
            {t("slug")}
          </label>
          <input
            id="ob-slug"
            name="slug"
            value={form.slug}
            onChange={handleChange}
            required
            pattern="[a-z0-9\-]+"
            minLength={3}
            maxLength={48}
            placeholder={t("slugPlaceholder")}
            className={inputClass}
          />
          <p className="text-xs text-[var(--color-muted)] mt-1">{t("slugHelp")}</p>
        </div>
        <div>
          <label htmlFor="ob-email" className={labelClass}>
            {t("email")}
          </label>
          <input
            id="ob-email"
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            placeholder={t("emailPlaceholder")}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ob-country" className={labelClass}>
            {t("country")}
          </label>
          <select
            id="ob-country"
            name="country"
            value={form.country}
            onChange={handleChange}
            required
            className={inputClass}
          >
            <option value="" disabled>
              {t("countryPlaceholder")}
            </option>
            {countryOptions(COUNTRY_CODES, locale).map((country) => (
              <option
                key={country.code}
                value={country.code}
                suppressHydrationWarning
              >
                {country.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ob-currency" className={labelClass}>
              {t("currency")}
            </label>
            <select
              id="ob-currency"
              name="currency"
              value={form.currency}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="" disabled>
                —
              </option>
              {CURRENCY_CODES.map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ob-delivery" className={labelClass}>
              {t("deliveryFee")}
            </label>
            <input
              id="ob-delivery"
              name="deliveryFee"
              type="number"
              min="0"
              step="0.01"
              value={form.deliveryFee}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>
        </div>
        <label className="flex items-start gap-2 text-sm text-[var(--color-foreground)]">
          <input
            type="checkbox"
            name="international"
            checked={form.international}
            onChange={handleChange}
            className="mt-1"
          />
          {t("international")}
        </label>
        {form.international && (
          <div>
            <label htmlFor="ob-delivery-abroad" className={labelClass}>
              {t("internationalFee")}
            </label>
            <input
              id="ob-delivery-abroad"
              name="internationalFee"
              type="number"
              min="0"
              step="0.01"
              value={form.internationalFee}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>
        )}
        <div>
          <label htmlFor="ob-language" className={labelClass}>
            {t("language")}
          </label>
          <select
            id="ob-language"
            name="language"
            value={form.language}
            onChange={handleChange}
            className={inputClass}
          >
            {LANGUAGES.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className={labelClass}>{t("otherLanguages")}</legend>
          <div className="flex flex-wrap gap-3 text-sm text-[var(--color-foreground)]">
            {LANGUAGES.filter(([code]) => code !== form.language).map(([code, name]) => (
              <label key={code} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={form.languages.includes(code)}
                  onChange={() => toggle("languages", code)}
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={labelClass}>{t("otherCurrencies")}</legend>
          <div className="flex flex-wrap gap-3 text-sm text-[var(--color-foreground)]">
            {["eur", "usd", "gbp", "xof", "xaf", "cad", "chf", "ngn", "ghs", "mad"]
              .filter((code) => CURRENCY_CODES.includes(code) && code !== form.currency)
              .map((code) => (
                <label key={code} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={form.currencies.includes(code)}
                    disabled={!form.currencies.includes(code) && extraCurrencies.length >= 5}
                    onChange={() => toggle("currencies", code)}
                  />
                  {code.toUpperCase()}
                </label>
              ))}
          </div>
        </fieldset>
        {form.currency &&
          extraCurrencies.filter(needsRate).map((code) => (
            <div key={code}>
              <label htmlFor={`ob-rate-${code}`} className={labelClass}>
                1 {form.currency.toUpperCase()} = … {code.toUpperCase()}
              </label>
              <input
                id={`ob-rate-${code}`}
                type="number"
                min="0"
                step="any"
                required
                value={form.rates[code] ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    rates: { ...prev.rates, [code]: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
          ))}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ob-tax" className={labelClass}>
              {t("taxRate")}
            </label>
            <input
              id="ob-tax"
              name="taxRate"
              type="number"
              min="0"
              max="100"
              step="any"
              value={form.taxRate}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="ob-tax-name" className={labelClass}>
              {t("taxName")}
            </label>
            <input
              id="ob-tax-name"
              name="taxName"
              maxLength={20}
              value={form.taxName}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label htmlFor="ob-tax-rates" className={labelClass}>
            {t("taxRates")}
          </label>
          <input
            id="ob-tax-rates"
            name="taxRates"
            placeholder="FR=20, DE=19"
            maxLength={1000}
            value={form.taxRates}
            onChange={handleChange}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ob-niche" className={labelClass}>
            {t("niche")}
          </label>
          <select
            id="ob-niche"
            name="niche"
            value={form.niche}
            onChange={handleChange}
            required
            className={inputClass}
          >
            <option value="" disabled>
              {t("nichePlaceholder")}
            </option>
            {NICHES.map((n) => (
              <option key={n} value={n}>
                {t(`niches.${n}`)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ob-product-type" className={labelClass}>
            {t("productType")}
          </label>
          <select
            id="ob-product-type"
            name="productType"
            value={form.productType}
            onChange={handleChange}
            required
            className={inputClass}
          >
            <option value="" disabled>
              {t("productTypePlaceholder")}
            </option>
            {PRODUCT_TYPES.map((p) => (
              <option key={p} value={p}>
                {t(`productTypes.${p}`)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ob-description" className={labelClass}>
            {t("description")}
          </label>
          <textarea
            id="ob-description"
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            placeholder={t("descriptionPlaceholder")}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ob-domain" className={labelClass}>
            {t("domain")}
          </label>
          <input
            id="ob-domain"
            name="domain"
            value={form.domain}
            onChange={handleChange}
            placeholder={t("domainPlaceholder")}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ob-phone" className={labelClass}>
            {t("phone")}
          </label>
          <input
            id="ob-phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="ob-logo" className={labelClass}>
            {t("logo")}
          </label>
          <input
            id="ob-logo"
            name="logoUrl"
            type="url"
            pattern="https://.*"
            value={form.logoUrl}
            onChange={handleChange}
            className={inputClass}
          />
        </div>
        <div className="flex items-center gap-3">
          <input
            id="ob-color"
            name="color"
            type="color"
            value={form.color || "#111827"}
            onChange={handleChange}
            className="h-10 w-14 rounded border border-[var(--color-border)]"
          />
          <label htmlFor="ob-color" className="text-sm font-medium text-[var(--color-foreground)]">
            {t("color")}
          </label>
        </div>
        <details className="space-y-4">
          <summary className="cursor-pointer text-sm font-medium text-[var(--color-foreground)]">
            {t("legal")}
          </summary>
          {(
            [
              ["legalName", "legalName"],
              ["address", "address"],
              ["registrationNumber", "registration"],
            ] as const
          ).map(([name, label]) => (
            <div key={name}>
              <label htmlFor={`ob-${name}`} className={labelClass}>
                {t(label)}
              </label>
              <input
                id={`ob-${name}`}
                name={name}
                value={form[name]}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          ))}
        </details>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {setupFee > 0 && (
          <p className="text-sm text-[var(--color-foreground)]">
            {t("setupFee", { amount: money(setupFee) })}
          </p>
        )}
        {prices.subscription_fee > 0 && (
          <p className="text-sm text-[var(--color-foreground)]">
            {t("subscriptionFee", { amount: money(prices.subscription_fee) })}
          </p>
        )}
        <button type="submit" disabled={loading} className="w-full btn-primary">
          {loading ? t("sending") : t("submit")}
        </button>
      </form>
    </div>
  )
}
