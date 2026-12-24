"use client"

import { useState } from "react"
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await medusaClient.client.fetch("/store/onboarding", {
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
        <p className="text-[var(--color-muted)]">{t("successText")}</p>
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
            {[
              ["fr", "Français"],
              ["en", "English"],
              ["de", "Deutsch"],
              ["es", "Español"],
              ["pt", "Português"],
            ].map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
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
        <button type="submit" disabled={loading} className="w-full btn-primary">
          {loading ? t("sending") : t("submit")}
        </button>
      </form>
    </div>
  )
}
