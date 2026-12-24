import type { MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import {
  createRegionsWorkflow,
  createShippingOptionsWorkflow,
  createTaxRegionsWorkflow,
  updateRegionsWorkflow,
  updateShippingOptionsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"

import { COUNTRY_CODES } from "./countries"

export type MarketInput = {
  slug: string
  stockLocationId: string
  country: string
  currency: string
  deliveryFee: number
  international: boolean
  shippingOptionId?: string
  internationalFee?: number
  internationalOptionId?: string
}

export type Market = {
  internationalOptionId?: string
  country: string
  currency: string
  shipCountries: string[]
  shippingOptionId: string
}

type Region = {
  id: string
  currency_code: string
  countries?: { iso_2: string }[]
}

// A country belongs to one region only: an existing one decides the currency.
async function ensureRegion(
  container: MedusaContainer,
  country: string,
  currency: string
): Promise<Region> {
  const regionModule = container.resolve(Modules.REGION) as any
  const regions = (await regionModule.listRegions(
    {},
    { relations: ["countries"], take: 200 }
  )) as Region[]
  const codes = (r: Region) => (r.countries ?? []).map((c) => c.iso_2)

  const withCountry = regions.find((r) => codes(r).includes(country))
  if (withCountry) return withCountry

  const sameCurrency = regions.find((r) => r.currency_code === currency)
  if (sameCurrency) {
    const countries = [...codes(sameCurrency), country]
    await updateRegionsWorkflow(container).run({
      input: { selector: { id: sameCurrency.id }, update: { countries } },
    })
    return { ...sameCurrency, countries: countries.map((iso_2) => ({ iso_2 })) }
  }

  const { result } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: currency.toUpperCase(),
          currency_code: currency,
          countries: [country],
          payment_providers: process.env.STRIPE_API_KEY
            ? ["pp_system_default", "pp_stripe_stripe"]
            : ["pp_system_default"],
        },
      ],
    },
  })
  return { id: result[0].id, currency_code: currency, countries: [{ iso_2: country }] }
}

async function ensureTaxRegion(container: MedusaContainer, country: string) {
  const tax = container.resolve(Modules.TAX) as any
  const existing = await tax.listTaxRegions({ country_code: country })
  if (!existing.length) {
    await createTaxRegionsWorkflow(container).run({
      input: [{ country_code: country, provider_id: "tp_system" }],
    })
  }
}

async function ensureStoreCurrency(container: MedusaContainer, currency: string) {
  const storeModule = container.resolve(Modules.STORE) as any
  const [store] = await storeModule.listStores(
    {},
    { relations: ["supported_currencies"] }
  )
  const current = (store?.supported_currencies ?? []) as {
    currency_code: string
    is_default: boolean
  }[]
  if (!store || current.some((c) => c.currency_code === currency)) return
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        supported_currencies: [
          ...current.map(({ currency_code, is_default }) => ({
            currency_code,
            is_default,
          })),
          { currency_code: currency, is_default: false },
        ],
      },
    },
  })
}

export async function setDeliveryFee(
  container: MedusaContainer,
  shippingOptionId: string,
  currency: string,
  amount: number
) {
  await updateShippingOptionsWorkflow(container).run({
    input: [{ id: shippingOptionId, prices: [{ currency_code: currency, amount }] }],
  })
}

/** Makes a new store able to sell: region, currency, delivery zone and price. */
export async function ensureMarket(
  container: MedusaContainer,
  input: MarketInput
): Promise<Market> {
  const region = await ensureRegion(container, input.country, input.currency)
  const currency = region.currency_code
  // Domestic price inside the store's own country, a second price elsewhere.
  const abroad = input.international
    ? COUNTRY_CODES.filter((code) => code !== input.country)
    : []
  const shipCountries = [input.country, ...abroad]
  const internationalFee = input.internationalFee ?? input.deliveryFee

  await ensureTaxRegion(container, input.country)
  await ensureStoreCurrency(container, currency)

  if (input.shippingOptionId) {
    await setDeliveryFee(container, input.shippingOptionId, currency, input.deliveryFee)
    if (input.internationalOptionId) {
      await setDeliveryFee(container, input.internationalOptionId, currency, internationalFee)
    }
    return {
      internationalOptionId: input.internationalOptionId,
      country: input.country,
      currency,
      shipCountries,
      shippingOptionId: input.shippingOptionId,
    }
  }

  const fulfillment = container.resolve(Modules.FULFILLMENT) as any
  const link = container.resolve(ContainerRegistrationKeys.LINK) as any
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any

  const { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
    filters: { type: "default" },
  })
  if (!profiles.length) throw new Error("No default shipping profile")

  const zone = (name: string, countries: string[]) => ({
    name,
    geo_zones: countries.map((country_code) => ({
      type: "country",
      country_code,
    })),
  })
  const [set] = await fulfillment.createFulfillmentSets([
    {
      name: `delivery-${input.slug}`,
      type: "shipping",
      service_zones: [
        zone(`zone-${input.slug}`, [input.country]),
        ...(abroad.length ? [zone(`abroad-${input.slug}`, abroad)] : []),
      ],
    },
  ])
  const zoneId = (name: string) =>
    (set.service_zones as { id: string; name: string }[]).find((z) => z.name === name)!.id
  const location = { stock_location_id: input.stockLocationId }
  await link.create({
    [Modules.STOCK_LOCATION]: location,
    [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
  })
  await link.create({
    [Modules.STOCK_LOCATION]: location,
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  const option = (label: string, code: string, service_zone_id: string, amount: number) => ({
    name: label,
    price_type: "flat" as const,
    provider_id: "manual_manual",
    service_zone_id,
    shipping_profile_id: profiles[0].id,
    type: { label, description: label, code },
    prices: [{ currency_code: currency, amount }],
    rules: [
      { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
      { attribute: "is_return", value: "false", operator: "eq" as const },
    ],
  })
  const { result } = await createShippingOptionsWorkflow(container).run({
    input: [
      option("Standard", "standard", zoneId(`zone-${input.slug}`), input.deliveryFee),
      ...(abroad.length
        ? [option("International", "international", zoneId(`abroad-${input.slug}`), internationalFee)]
        : []),
    ],
  })

  return {
    country: input.country,
    currency,
    shipCountries,
    shippingOptionId: result[0].id,
    internationalOptionId: result[1]?.id,
  }
}
