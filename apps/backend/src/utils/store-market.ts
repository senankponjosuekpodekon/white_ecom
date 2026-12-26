import type { MedusaContainer } from "@medusajs/framework/types"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"
import { resolveRates } from "./currency"
import { ensureMarket } from "./market"
import { deepMerge } from "./merge"
import { signupContent } from "./store-content"
import { templateDesign, templateFor } from "./templates"

/** Region, delivery, currencies, design and starter texts of one store. */
export async function setupStoreMarket(
  container: MedusaContainer,
  input: { clientId: string; slug: string; stockLocationId: string }
) {
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const [client] = (await service.listClients(
    { id: input.clientId },
    {}
  )) as unknown as ClientRecord[]
  const config = (client.config ?? {}) as Record<string, any>
  const main = String(config.defaultCurrency ?? "eur").toLowerCase()
  const rates = resolveRates(main, config.extraCurrencies ?? [], config.rates)
  const market = await ensureMarket(container, {
    slug: input.slug,
    stockLocationId: input.stockLocationId,
    country: String(config.defaultCountry ?? "fr").toLowerCase(),
    currency: main,
    rates,
    deliveryFee: Number(config.deliveryFee ?? 0),
    international: config.international === true,
    shippingOptionId: config.shipping_option_id,
    internationalFee: Number(config.internationalFee ?? config.deliveryFee ?? 0),
    internationalOptionId: config.international_option_id,
  })
  const locale = String(config.defaultLanguage ?? config.defaultLocale ?? "fr")
  const typed = (client.content ?? {}) as Record<string, any>
  const template = templateFor(config.design?.template ?? config.niche)
  const languages: string[] = [...new Set<string>([locale, ...(config.supportedLanguages ?? [])])]
  const starter = (code: string) => signupContent(signupDetails(client, market.currency), code)
  await service.updateClients({
    id: client.id,
    config: {
      ...config,
      name: config.name ?? client.name,
      defaultCountry: market.country.toUpperCase(),
      defaultCurrency: market.currency,
      currencies: [market.currency, ...Object.keys(rates)],
      rates,
      defaultLanguage: locale,
      supportedLanguages: languages,
      shipCountries: market.shipCountries,
      internationalFee: config.internationalFee ?? config.deliveryFee ?? 0,
      international_option_id: market.internationalOptionId,
      design: {
        ...templateDesign(template, config.primaryColor),
        ...(config.design ?? {}),
      },
      shipping_option_id: market.shippingOptionId,
    },
    // Texts already written for a language are left alone.
    content: {
      ...typed,
      ...Object.fromEntries(
        languages.map((code) => [code, deepMerge(starter(code), typed[code] ?? {})])
      ),
    },
  })
  return market
}

function signupDetails(client: ClientRecord, currency: string) {
  const config = (client.config ?? {}) as Record<string, any>
  const typed = (client.content ?? {}) as Record<string, any>
  return {
    template: templateFor(config.design?.template ?? config.niche),
    deliveryFee: Number(config.deliveryFee ?? 0),
    currency,
    cashOnDelivery: process.env.MANUAL_PAYMENT_ENABLED === "true",
    name: client.name,
    description: typed.description,
    email: client.contact_email,
    phone: config.phone,
    address: config.address,
    legalName: config.legalName,
    registrationNumber: config.registrationNumber,
  }
}

/** Replaces the policies and terms of a store by the current starter texts. */
export async function refreshLegalTexts(container: MedusaContainer, clientId: string) {
  const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
  const [client] = (await service.listClients(
    { id: clientId },
    {}
  )) as unknown as ClientRecord[]
  if (!client) return null
  const config = (client.config ?? {}) as Record<string, any>
  const content = (client.content ?? {}) as Record<string, any>
  const languages: string[] = [
    ...new Set(
      [config.defaultLanguage ?? "fr", ...((config.supportedLanguages ?? []) as string[])]
        .map((code) => String(code).trim().toLowerCase())
        .filter((code) => /^(fr|en|de|es|pt)$/.test(code))
    ),
  ]
  const updated = Object.fromEntries(
    languages.map((code) => {
      const fresh = signupContent(signupDetails(client, config.defaultCurrency ?? "eur"), code)
      const current = content[code] ?? {}
      return [
        code,
        {
          ...current,
          policies: fresh.policies,
          legal: { ...(current.legal ?? {}), terms: fresh.legal.terms },
        },
      ]
    })
  )
  await service.updateClients({ id: client.id, content: { ...content, ...updated } })
  return languages
}
