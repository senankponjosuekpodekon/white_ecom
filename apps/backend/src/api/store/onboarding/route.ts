import { z } from "@medusajs/framework/zod"
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { RESERVED_SLUGS } from "../../../utils/tenancy"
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
  if (preset) config["preset"] = preset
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
  if (niche) config["niche"] = niche
  const content: Record<string, unknown> = {}
  if (description) content["description"] = description

  try {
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

  try {
    const notifications = req.scope.resolve(Modules.NOTIFICATION) as any
    await notifications.createNotifications({
      to: email,
      channel: "email",
      template: "request-received",
      data: { locale, store: name },
    })
  } catch (notifyError) {
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).warn(
      `[onboarding] confirmation non envoyée: ${(notifyError as Error).message}`
    )
  }

  res.status(201).json({ ok: true, slug })
}
