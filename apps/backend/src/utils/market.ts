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

import { priceList, type Rates } from "./currency"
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
  rates?: Rates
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

// One region per currency, open to every country: Medusa refuses an order whose
// country is outside the region's list, and a buyer pays in any currency from
// anywhere the store delivers. The store's delivery zones decide where that is.
export async function ensureRegion(container: MedusaContainer, currency: string): Promise<string> {
  const regionModule = container.resolve(Modules.REGION) as any
  const regions = (await regionModule.listRegions(
    {},
    { relations: ["countries"], take: 200 }
  )) as Region[]
  const sameCurrency = regions.find((r) => r.currency_code === currency)

  if (sameCurrency) {
    if (sameCurrency.countries?.length) await openRegion(container, sameCurrency.id)
    return sameCurrency.id
  }

  const { result: created } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: currency.toUpperCase(),
          currency_code: currency,
          countries: [],
          payment_providers: process.env.STRIPE_API_KEY
            ? ["pp_system_default", "pp_stripe_stripe"]
            : ["pp_system_default"],
        },
      ],
    },
  })
  return created[0].id
}

export async function openRegion(container: MedusaContainer, id: string) {
  // Region country assignment is a full replace; ownership is cleared directly
  // for the empty-list case.
  const regionModule = container.resolve(Modules.REGION) as any
  await regionModule.updateCountries({
    selector: { region_id: id },
    data: { region_id: null },
  })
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
  amount: number,
  rates: Rates = {}
) {
  await updateShippingOptionsWorkflow(container).run({
    input: [{ id: shippingOptionId, prices: priceList(amount, currency, rates) }],
  })
}

/** Makes a new store able to sell: region, currency, delivery zone and price. */
export async function ensureMarket(
  container: MedusaContainer,
  input: MarketInput
): Promise<Market> {
  const currency = input.currency
  const rates = input.rates ?? {}
  await ensureRegion(container, currency)
  for (const extra of Object.keys(rates)) {
    await ensureRegion(container, extra)
    await ensureStoreCurrency(container, extra)
  }
  // Domestic price inside the store's own country, a second price elsewhere.
  const abroad = input.international
    ? COUNTRY_CODES.filter((code) => code !== input.country)
    : []
  const shipCountries = [input.country, ...abroad]
  const internationalFee = input.internationalFee ?? input.deliveryFee

  await ensureTaxRegion(container, input.country)
  await ensureStoreCurrency(container, currency)

  if (input.shippingOptionId) {
    await setDeliveryFee(container, input.shippingOptionId, currency, input.deliveryFee, rates)
    if (input.internationalOptionId) {
      await setDeliveryFee(container, input.internationalOptionId, currency, internationalFee, rates)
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
  // A previous attempt may have stopped half way: reuse what it created.
  const name = `delivery-${input.slug}`
  const relations = ["service_zones", "service_zones.shipping_options"]
  let [set] = await fulfillment.listFulfillmentSets({ name }, { relations })
  if (!set) {
    await fulfillment.createFulfillmentSets([
      {
        name,
        type: "shipping",
        service_zones: [
          zone(`zone-${input.slug}`, [input.country]),
          ...(abroad.length ? [zone(`abroad-${input.slug}`, abroad)] : []),
        ],
      },
    ])
    ;[set] = await fulfillment.listFulfillmentSets({ name }, { relations })
  }
  type Zone = { id: string; name: string; shipping_options?: { id: string }[] }
  const findZone = (zoneName: string) =>
    (set.service_zones as Zone[]).find((z) => z.name === zoneName)
  const zoneId = (zoneName: string) => findZone(zoneName)!.id
  // Linking twice is a no-op for the link service.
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
    prices: priceList(amount, currency, rates),
    rules: [
      { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
      { attribute: "is_return", value: "false", operator: "eq" as const },
    ],
  })
  const wanted = [
    { zone: `zone-${input.slug}`, label: "Standard", code: "standard", amount: input.deliveryFee },
    ...(abroad.length
      ? [{ zone: `abroad-${input.slug}`, label: "International", code: "international", amount: internationalFee }]
      : []),
  ]
  const ids: string[] = []
  for (const item of wanted) {
    const existing = findZone(item.zone)?.shipping_options?.[0]?.id
    if (existing) {
      await setDeliveryFee(container, existing, currency, item.amount, rates)
      ids.push(existing)
      continue
    }
    const { result } = await createShippingOptionsWorkflow(container).run({
      input: [option(item.label, item.code, zoneId(item.zone), item.amount)],
    })
    ids.push(result[0].id)
  }

  return {
    country: input.country,
    currency,
    shipCountries,
    shippingOptionId: ids[0],
    internationalOptionId: ids[1],
  }
}
