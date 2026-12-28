import { z } from "@medusajs/framework/zod"
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../../../modules/client"
import type ClientModuleService from "../../../modules/client/service"
import { resolveRates } from "../../../utils/currency"
import { autoDelivery } from "../../../utils/deliver-store"
import { backendUrl } from "../../../utils/invite"
import { parseTaxRates } from "../../../utils/tax"
import { signThemeToken } from "../../../utils/theme-token"
import { subscriptionFee } from "../../../utils/billing"
import { setupFee } from "../../../utils/payments"
import { platformCurrency } from "../../../utils/platform-payments"
import { RESERVED_SLUGS, hostInUse } from "../../../utils/tenancy"
import { createClientRequestWorkflow } from "../../../workflows/client-request"

const requestSchema = z.object({
  slug: z
    .string()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9-]+$/, "slug must be lowercase letters, digits and dashes")
    .refine((slug) => !RESERVED_SLUGS.includes(slug), "slug is reserved"),
  name: z.string().min(1).max(120),
  email: z.string().email(),
  domain: z
    .string()
    .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i, "Invalid domain")
    .optional(),
  locale: z.enum(["fr", "en", "de", "es", "pt"]).optional(),
  country: z.string().regex(/^[a-z]{2}$/i).optional(),
  currency: z.string().regex(/^[a-z]{3}$/i).optional(),
  delivery_fee: z.number().min(0).max(10_000_000).optional(),
  international: z.boolean().optional(),
  international_fee: z.number().min(0).max(10_000_000).optional(),
  languages: z.array(z.enum(["fr", "en", "de", "es", "pt"])).max(5).optional(),
  currencies: z.array(z.string().regex(/^[a-z]{3}$/i)).max(5).optional(),
  rates: z.record(z.string(), z.number().positive().max(1_000_000)).optional(),
  tax_rate: z.number().min(0).max(100).optional(),
  tax_name: z.string().max(20).optional(),
  tax_rates: z.string().max(1000).optional(),
  phone: z.string().max(40).optional(),
  legal_name: z.string().max(160).optional(),
  address: z.string().max(300).optional(),
  registration_number: z.string().max(80).optional(),
  primary_color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, "primary_color must be a hex color")
    .optional(),
  logo_url: z.string().url().startsWith("https://").optional(),
  preset: z.string().min(1).max(64).optional(),
  font: z.string().min(1).max(64).optional(),
  business_model: z.string().min(1).max(64).optional(),
  niche: z.string().min(1).max(64).optional(),
  description: z.string().max(2000).optional(),
})

// Public self-service onboarding: a prospect submits a shop request that lands
// as a `pending` client row for super-admin approval. Rate-limited via
// middleware (5/hour/IP).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parse = requestSchema.safeParse(req.body)
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body", issues: parse.error.issues })
    return
  }

  const {
    slug,
    name,
    email,
    domain,
    locale,
    primary_color,
    logo_url,
    preset,
    font,
    business_model,
    niche,
    description,
  } = parse.data
  const extra = parse.data

  // The merchant's brand choices land directly on the pending client's
  // config/content so provisioning delivers a pre-branded boutique.
  const config: Record<string, unknown> = {}
  if (primary_color) config["primaryColor"] = primary_color
  if (logo_url) config["logoUrl"] = logo_url
  if (preset) config["designPreset"] = preset
  if (font) config["font"] = font
  if (business_model) config["businessModel"] = business_model
  if (locale) {
    config["defaultLocale"] = locale
    config["defaultLanguage"] = locale
  }
  if (extra.country) config["defaultCountry"] = extra.country.toUpperCase()
  if (extra.currency) config["defaultCurrency"] = extra.currency.toLowerCase()
  if (extra.delivery_fee !== undefined) config["deliveryFee"] = extra.delivery_fee
  if (extra.international) config["international"] = true
  if (extra.international_fee !== undefined) config["internationalFee"] = extra.international_fee
  if (extra.phone) config["phone"] = extra.phone
  if (extra.legal_name) config["legalName"] = extra.legal_name
  if (extra.address) config["address"] = extra.address
  if (extra.registration_number) config["registrationNumber"] = extra.registration_number
  if (extra.languages?.length) config["supportedLanguages"] = extra.languages
  if (extra.tax_rate) config["taxRate"] = extra.tax_rate
  if (extra.tax_name) config["taxName"] = extra.tax_name
  if (extra.tax_rates?.trim()) {
    const taxRates = parseTaxRates(extra.tax_rates)
    if (!taxRates) {
      res.status(400).json({ error: "Invalid tax rates, expected FR=20, DE=19" })
      return
    }
    config["taxRates"] = taxRates
  }
  if (extra.currencies?.length) {
    const main = (extra.currency ?? "eur").toLowerCase()
    const wanted = extra.currencies.map((c) => c.toLowerCase()).filter((c) => c !== main)
    const rates = resolveRates(main, wanted, extra.rates)
    const missing = wanted.filter((c) => !rates[c])
    if (missing.length) {
      res.status(400).json({ error: `Missing exchange rate: ${missing.join(", ")}` })
      return
    }
    config["extraCurrencies"] = wanted
    config["rates"] = rates
  }
  if (niche) config["niche"] = niche
  const content: Record<string, unknown> = {}
  if (description) content["description"] = description

  try {
    if (domain) {
      const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
      const clients = (await service.listClients({}, { take: null })) as unknown as Array<{
        id: string
        slug: string
        domains?: string[] | null
        storefront_url?: string | null
      }>
      if (hostInUse(clients, domain)) {
        res.status(409).json({ error: `Domain "${domain}" is already used` })
        return
      }
    }
    await createClientRequestWorkflow(req.scope).run({
      input: {
        slug,
        name,
        contactEmail: email,
        domains: domain ? [domain] : [],
        config,
        content,
      },
    })
  } catch (error) {
    if ((error as Error).name === "DuplicateError" || (error as { type?: string }).type === "duplicate_error") {
      res.status(409).json({ error: `Slug "${slug}" is already taken` })
      return
    }
    throw error
  }

  // Notify the super-admin that a new boutique request landed. Best-effort:
  // a missing ADMIN_NOTIFICATION_EMAIL or an email provider failure must never
  // fail the request.
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL
  if (adminEmail) {
    try {
      const notificationModule = req.scope.resolve(Modules.NOTIFICATION) as {
        createNotifications: (input: {
          to: string
          channel: string
          template: string
          data: Record<string, unknown>
        }) => Promise<unknown>
      }
      await notificationModule.createNotifications({
        to: adminEmail,
        channel: "email",
        template: "client-request",
        data: {
          client: { slug, name, email, domain, niche, description },
        },
      })
    } catch (notifyError) {
      req.scope.resolve(ContainerRegistrationKeys.LOGGER).warn(
        `[onboarding] notification admin échouée: ${(notifyError as Error).message}`
      )
    }
  }

  let confirmationSent = false
  const emailConfigured = Boolean(process.env.RESEND_API_KEY)
  if (!autoDelivery() || emailConfigured) {
    try {
      const notifications = req.scope.resolve(Modules.NOTIFICATION) as any
      // With automatic delivery the store is created once the email is confirmed.
      let link: string | undefined
      if (autoDelivery()) {
        const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
        const [created] = await service.listClients({ slug }, {})
        const token = signThemeToken({ kind: "confirm", owner: created.id }, 48 * 3600)
        link = `${backendUrl()}/confirm?token=${token}`
      }
      await notifications.createNotifications({
        to: email,
        channel: "email",
        template: link ? "confirm-request" : "request-received",
        data: { locale, store: name, link },
      })
      confirmationSent = Boolean(link)
    } catch (notifyError) {
      req.scope.resolve(ContainerRegistrationKeys.LOGGER).warn(
        `[onboarding] confirmation non envoyée: ${(notifyError as Error).message}`
      )
    }
  } else {
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).warn(
      "[onboarding] confirmation impossible: RESEND_API_KEY absent"
    )
  }

  // Do not tell the applicant to confirm by email when no provider could send it.
  res.status(201).json({ ok: true, slug, confirm: confirmationSent })
}

/** So that the price is known before the form is sent. */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({
    setup_fee: autoDelivery() ? setupFee() : 0,
    subscription_fee: subscriptionFee(),
    currency: platformCurrency(),
  })
}
