import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "../utils/client-resolver"
import { ensureMarket } from "../utils/market"
import { signupContent } from "../utils/store-content"
import { templateDesign, templateFor } from "../utils/templates"
import { shopUrl } from "../utils/tenancy"
import { deepMerge } from "../utils/merge"
import {
  createVercelProject,
  deleteVercelProject,
  disableSsoProtection,
  getVercelProject,
  triggerVercelDeploy,
  upsertVercelEnv,
  vercelConfigured,
} from "../utils/vercel"

type ProvisionInput = {
  slug: string
  name?: string
  contactEmail?: string
  domains?: string[]
  config?: Record<string, unknown>
  content?: Record<string, unknown>
}

function clientService(container: {
  resolve: <T>(key: string) => T
}): ClientModuleService {
  return container.resolve<ClientModuleService>(CLIENT_MODULE)
}

const upsertClientStep = createStep(
  "upsert-client",
  async (input: ProvisionInput, { container }) => {
    const service = clientService(container)
    const existing = (await service.listClients(
      { slug: input.slug },
      {}
    )) as unknown as ClientRecord[]

    if (existing.length) {
      const current = existing[0]
      await service.updateClients({
        id: current.id,
        name: input.name ?? current.name,
        contact_email: input.contactEmail ?? current.contact_email,
        domains: (input.domains ?? current.domains) as unknown as Record<string, unknown>,
        config: { ...(current.config ?? {}), ...(input.config ?? {}) },
        content: { ...(current.content ?? {}), ...(input.content ?? {}) },
        status: "provisioning",
        error: null,
      })
      return new StepResponse(
        { id: current.id, slug: current.slug, created: false },
        { id: current.id, created: false, previousStatus: current.status }
      )
    }

    const created = (await service.createClients({
      slug: input.slug,
      name: input.name ?? input.slug,
      contact_email: input.contactEmail ?? null,
      domains: (input.domains ?? []) as unknown as Record<string, unknown>,
      config: input.config ?? {},
      content: input.content ?? {},
      status: "provisioning",
    })) as unknown as ClientRecord

    return new StepResponse(
      { id: created.id, slug: created.slug, created: true },
      { id: created.id, created: true, previousStatus: "pending" }
    )
  },
  async (prev, { container }) => {
    if (!prev) return
    const service = clientService(container)
    if (prev.created) {
      await service.deleteClients(prev.id)
    } else {
      await service.updateClients({
        id: prev.id,
        status: prev.previousStatus as "pending" | "provisioning" | "active" | "suspended" | "rejected" | "failed",
      })
    }
  }
)

const createSalesChannelStep = createStep(
  "create-sales-channel",
  async (input: { clientId: string; slug: string }, { container }) => {
    const service = clientService(container)
    const clients = (await service.listClients(
      { id: input.clientId },
      {}
    )) as unknown as ClientRecord[]
    const existing = clients[0]?.sales_channel_id
    if (existing) {
      return new StepResponse({ id: existing, created: false })
    }

    const salesChannelModule = container.resolve(Modules.SALES_CHANNEL) as {
      createSalesChannels: (
        data: { name: string; description?: string }[]
      ) => Promise<{ id: string }[]>
      deleteSalesChannels: (ids: string[]) => Promise<void>
    }
    const [channel] = await salesChannelModule.createSalesChannels([
      { name: input.slug, description: `Sales channel for client ${input.slug}` },
    ])
    return new StepResponse({ id: channel.id, created: true })
  },
  async (prev, { container }) => {
    if (!prev?.created || !prev.id) return
    const salesChannelModule = container.resolve(Modules.SALES_CHANNEL) as {
      deleteSalesChannels: (ids: string[]) => Promise<void>
    }
    await salesChannelModule.deleteSalesChannels([prev.id])
  }
)

const createPublishableKeyStep = createStep(
  "create-publishable-key",
  async (input: { clientId: string; slug: string }, { container }) => {
    const service = clientService(container)
    const clients = (await service.listClients(
      { id: input.clientId },
      {}
    )) as unknown as ClientRecord[]
    const existing = clients[0]
    if (existing?.publishable_key && existing.publishable_key_id) {
      return new StepResponse({
        id: existing.publishable_key_id,
        token: existing.publishable_key,
        created: false,
      })
    }

    const apiKeyModule = container.resolve(Modules.API_KEY) as {
      createApiKeys: (
        data: { title: string; type: string; created_by: string }[]
      ) => Promise<{ id: string; token: string }[]>
      deleteApiKeys: (ids: string[]) => Promise<void>
    }
    const [key] = await apiKeyModule.createApiKeys([
      {
        title: `storefront-${input.slug}`,
        type: "publishable",
        created_by: "provisioning",
      },
    ])
    return new StepResponse({ id: key.id, token: key.token, created: true })
  },
  async (prev, { container }) => {
    if (!prev?.created || !prev.id) return
    const apiKeyModule = container.resolve(Modules.API_KEY) as {
      deleteApiKeys: (ids: string[]) => Promise<void>
    }
    await apiKeyModule.deleteApiKeys([prev.id])
  }
)

const linkKeyToChannelStep = createStep(
  "link-key-to-channel",
  async (input: { keyId: string; channelId: string }, { container }) => {
    const remoteLink = container.resolve(ContainerRegistrationKeys.LINK) as {
      create: (data: unknown) => Promise<unknown>
      dismiss: (data: unknown) => Promise<unknown>
    }
    const link = {
      [Modules.API_KEY]: { publishable_key_id: input.keyId },
      [Modules.SALES_CHANNEL]: { sales_channel_id: input.channelId },
    }
    await remoteLink.create(link)
    return new StepResponse(link)
  },
  async (prev, { container }) => {
    if (!prev) return
    const remoteLink = container.resolve(ContainerRegistrationKeys.LINK) as {
      dismiss: (data: unknown) => Promise<unknown>
    }
    await remoteLink.dismiss(prev)
  }
)

const createStockLocationStep = createStep(
  "create-stock-location",
  async (input: { clientId: string; slug: string }, { container }) => {
    const service = clientService(container)
    const clients = (await service.listClients(
      { id: input.clientId },
      {}
    )) as unknown as ClientRecord[]
    const existing = (clients[0]?.config as { stock_location_id?: string } | undefined)
      ?.stock_location_id
    if (existing) {
      return new StepResponse({ id: existing, created: false })
    }

    const stockLocationModule = container.resolve(Modules.STOCK_LOCATION) as {
      createStockLocations: (
        data: { name: string }[]
      ) => Promise<{ id: string }[]>
      deleteStockLocations: (ids: string[]) => Promise<void>
    }
    const [location] = await stockLocationModule.createStockLocations([
      { name: `shop-${input.slug}` },
    ])
    return new StepResponse({ id: location.id, created: true })
  },
  async (prev, { container }) => {
    if (!prev?.created || !prev.id) return
    const stockLocationModule = container.resolve(Modules.STOCK_LOCATION) as {
      deleteStockLocations: (ids: string[]) => Promise<void>
    }
    await stockLocationModule.deleteStockLocations([prev.id])
  }
)

const linkLocationToChannelStep = createStep(
  "link-location-to-channel",
  async (
    input: { locationId: string; channelId: string; locationCreated: boolean },
    { container }
  ) => {
    if (!input.locationCreated) {
      return new StepResponse(null)
    }
    const remoteLink = container.resolve(ContainerRegistrationKeys.LINK) as {
      create: (data: unknown) => Promise<unknown>
      dismiss: (data: unknown) => Promise<unknown>
    }
    const link = {
      [Modules.SALES_CHANNEL]: { sales_channel_id: input.channelId },
      [Modules.STOCK_LOCATION]: { stock_location_id: input.locationId },
    }
    await remoteLink.create(link)
    return new StepResponse(link)
  },
  async (prev, { container }) => {
    if (!prev) return
    const remoteLink = container.resolve(ContainerRegistrationKeys.LINK) as {
      dismiss: (data: unknown) => Promise<unknown>
    }
    await remoteLink.dismiss(prev)
  }
)

// Without a region, delivery zone and price, no order can be placed.
const setupMarketStep = createStep(
  "setup-market",
  async (
    input: { clientId: string; slug: string; stockLocationId: string },
    { container }
  ) => {
    const service = clientService(container)
    const [client] = (await service.listClients(
      { id: input.clientId },
      {}
    )) as unknown as ClientRecord[]
    const config = (client.config ?? {}) as Record<string, any>
    const market = await ensureMarket(container, {
      slug: input.slug,
      stockLocationId: input.stockLocationId,
      country: String(config.defaultCountry ?? "fr").toLowerCase(),
      currency: String(config.defaultCurrency ?? "eur").toLowerCase(),
      deliveryFee: Number(config.deliveryFee ?? 0),
      international: config.international === true,
      shippingOptionId: config.shipping_option_id,
      internationalFee: Number(config.internationalFee ?? config.deliveryFee ?? 0),
      internationalOptionId: config.international_option_id,
    })
    const locale = String(config.defaultLanguage ?? config.defaultLocale ?? "fr")
    const typed = (client.content ?? {}) as Record<string, any>
    const template = templateFor(config.design?.template ?? config.niche)
    const starter = signupContent(
      {
        template,
        deliveryFee: Number(config.deliveryFee ?? 0),
        currency: market.currency,
        cashOnDelivery: process.env.MANUAL_PAYMENT_ENABLED === "true",
        name: client.name,
        description: typed.description,
        email: client.contact_email,
        phone: config.phone,
        address: config.address,
        legalName: config.legalName,
        registrationNumber: config.registrationNumber,
      },
      locale
    )
    await service.updateClients({
      id: client.id,
      config: {
        ...config,
        name: config.name ?? client.name,
        defaultCountry: market.country.toUpperCase(),
        defaultCurrency: market.currency,
        currencies: [market.currency],
        defaultLanguage: locale,
        supportedLanguages: config.supportedLanguages ?? [locale],
        shipCountries: market.shipCountries,
        internationalFee: config.internationalFee ?? config.deliveryFee ?? 0,
        international_option_id: market.internationalOptionId,
        design: {
          ...templateDesign(template, config.primaryColor),
          ...(config.design ?? {}),
        },
        shipping_option_id: market.shippingOptionId,
      },
      // Texts already written for this language are left alone.
      content: { ...typed, [locale]: deepMerge(starter, typed[locale] ?? {}) },
    })
    return new StepResponse(market)
  }
)

const provisionVercelStep = createStep(
  "provision-vercel",
  async (input: { slug: string; publishableKey: string }) => {
    // Shared storefront: the store is reachable at once, nothing to deploy.
    const shared = shopUrl(input.slug)
    if (shared) {
      return new StepResponse({
        storefrontUrl: shared as string | null,
        created: false,
        projectName: null as string | null,
      })
    }
    if (!vercelConfigured()) {
      return new StepResponse({
        storefrontUrl: null as string | null,
        created: false,
        projectName: null as string | null,
      })
    }

    const projectName = `shop-${input.slug}`
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .slice(0, 52)
    const backendUrl =
      process.env.PLATFORM_BACKEND_URL ??
      process.env.MEDUSA_BACKEND_URL ??
      "http://localhost:9000"

    let project
    let createdNow = false
    try {
      project = await getVercelProject(projectName)
    } catch {
      project = await createVercelProject(projectName)
      createdNow = true
    }
    if (createdNow) {
      // Accounts with deployment protection on would otherwise gate the shop
      // behind a Vercel login. Best-effort: keep provisioning going.
      await disableSsoProtection(project.name).catch(() => undefined)
    }

    await upsertVercelEnv(
      project.id,
      "NEXT_PUBLIC_MEDUSA_BACKEND_URL",
      backendUrl
    )
    await upsertVercelEnv(
      project.id,
      "NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY",
      input.publishableKey
    )
    await upsertVercelEnv(
      project.id,
      "NEXT_PUBLIC_MINIMOG_ENABLED",
      "true"
    )
    // Payment settings shared by the platform's shops.
    for (const name of ["STRIPE_PUBLISHABLE_KEY", "MANUAL_PAYMENT_ENABLED"]) {
      const value = process.env[name]
      if (value) {
        await upsertVercelEnv(project.id, name, value)
      }
    }
    await triggerVercelDeploy(project)
    // Canonical project URL — stable across redeploys, unlike the
    // per-deployment <random>-vercel.app alias returned by the API.
    const storefrontUrl = `https://${project.name}.vercel.app`

    return new StepResponse({
      storefrontUrl,
      // Compensation must never delete a project that already existed.
      created: createdNow,
      projectName: project.name,
    })
  },
  async (prev) => {
    if (!prev?.created || !prev.projectName) return
    await deleteVercelProject(prev.projectName).catch(() => undefined)
  }
)

const activateClientStep = createStep(
  "activate-client",
  async (
    input: {
      clientId: string
      channelId: string
      keyId: string
      publishableKey: string
      storefrontUrl: string | null
      stockLocationId: string | null
    },
    { container }
  ) => {
    const service = clientService(container)
    const clients = (await service.listClients(
      { id: input.clientId },
      {}
    )) as unknown as ClientRecord[]
    await service.updateClients({
      id: input.clientId,
      status: "active",
      sales_channel_id: input.channelId,
      publishable_key_id: input.keyId,
      publishable_key: input.publishableKey,
      storefront_url: input.storefrontUrl,
      config: {
        ...((clients[0]?.config ?? {}) as Record<string, unknown>),
        ...(input.stockLocationId
          ? { stock_location_id: input.stockLocationId }
          : {}),
      },
      error: null,
    })
    return new StepResponse({ id: input.clientId })
  }
)

export const provisionClientWorkflow = createWorkflow(
  "provision-client",
  (input: ProvisionInput) => {
    const upserted = upsertClientStep(input)

    const channelInput = transform({ upserted }, ({ upserted }) => ({
      clientId: upserted.id,
      slug: upserted.slug,
    }))
    const channel = createSalesChannelStep(channelInput)
    const key = createPublishableKeyStep(channelInput)
    linkKeyToChannelStep(
      transform({ key, channel }, ({ key, channel }) => ({
        keyId: key.id,
        channelId: channel.id,
      }))
    )
    const location = createStockLocationStep(channelInput)
    linkLocationToChannelStep(
      transform({ location, channel }, ({ location, channel }) => ({
        locationId: location.id,
        channelId: channel.id,
        locationCreated: location.created,
      }))
    )
    const market = setupMarketStep(
      transform({ upserted, location }, ({ upserted, location }) => ({
        clientId: upserted.id,
        slug: upserted.slug,
        stockLocationId: location.id,
      }))
    )
    const vercel = provisionVercelStep(
      transform({ upserted, key }, ({ upserted, key }) => ({
        slug: upserted.slug,
        publishableKey: key.token,
      }))
    )
    const activated = activateClientStep(
      transform(
        { upserted, channel, key, vercel, location, market },
        ({ upserted, channel, key, vercel, location }) => ({
          clientId: upserted.id,
          channelId: channel.id,
          keyId: key.id,
          publishableKey: key.token,
          storefrontUrl: vercel.storefrontUrl,
          stockLocationId: location.id,
        })
      )
    )

    return new WorkflowResponse(activated)
  }
)
