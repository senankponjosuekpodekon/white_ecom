import { defineMiddlewares, authenticate } from "@medusajs/framework/http"
import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createIpRateLimiter } from "../utils/rate-limit"
import { paymentSettings } from "../utils/shop-payments"
import { resolveRequestClient } from "../utils/client-resolver"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import { classifyAdminRoute } from "../utils/merchant-access"
import { channelProductIds } from "../utils/channel-products"
import type { ClientRecord } from "../utils/client-resolver"
import { REVIEW_MODULE } from "../modules/review"
import { isValidImageUpload } from "../utils/image-upload"
import {
  keyClient,
  scopedIdentifier,
  shopOfCustomer,
  signInIdentifier,
  unscopedIdentifier,
} from "../utils/buyer-accounts"
import type ReviewModuleService from "../modules/review/service"

// Reject store calls whose publishable key belongs to a tenant that is no
// longer active (suspended/rejected/failed). Keys not owned by a tenant
// (e.g. the platform key) are unaffected.
const BLOCKED_CLIENT_STATUSES = new Set(["suspended", "rejected", "failed"])
async function activeTenantGuard(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const header = req.headers["x-publishable-api-key"]
  const key = Array.isArray(header) ? header[0] : header
  if (!key) {
    next()
    return
  }
  try {
    const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
    const clients = (await service.listClients(
      { publishable_key: key },
      {}
    )) as unknown as ClientRecord[]
    const client = clients[0]
    if (client && BLOCKED_CLIENT_STATUSES.has(client.status)) {
      res.status(403).json({ message: "This store is not available" })
      return
    }
  } catch {
    // Client module unavailable: do not block the store.
  }
  next()
}

// Sign-in, registration and password reset of buyers happen inside the store
// that asks: the identifier names it.
async function buyerIdentifier(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    const action = req.originalUrl.split("?")[0].split("/").filter(Boolean)[3]?.toLowerCase()
    const body = (req.body ?? {}) as { email?: unknown; identifier?: unknown }
    // A new password comes with a signed token that already names the account.
    if (action === "update") {
      next()
      return
    }
    const field = action === "reset-password" ? "identifier" : "email"
    const value = body[field]
    if (typeof value === "string" && value) {
      const client = await keyClient(req)
      const email = unscopedIdentifier(value)
      // Without a store, a buyer cannot name one either.
      const identifier = !client
        ? email
        : action === "register"
          ? scopedIdentifier(email, client.id)
          : await signInIdentifier(req.scope, email, client.id)
      body[field] = identifier
      const validated = req.validatedBody as Record<string, unknown> | undefined
      if (validated) validated[field] = identifier
    }
    next()
  } catch (error) {
    console.error("[buyer-identifier]", (error as Error).message)
    res.status(500).json({ message: "Sign-in is unavailable" })
  }
}

// A buyer signed in to one store is nobody in another.
async function buyerOfThisStore(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    const auth = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } })
      .auth_context
    if (auth?.actor_type !== "customer" || !auth.actor_id) {
      next()
      return
    }
    const customers = req.scope.resolve(Modules.CUSTOMER) as any
    const [customer] = await customers.listCustomers({ id: auth.actor_id }, { take: 1 })
    const shop = shopOfCustomer(customer)
    if (shop && shop !== (await keyClient(req))?.id) {
      res.status(401).json({ message: "Unauthorized" })
      return
    }
    next()
  } catch (error) {
    console.error("[buyer-store]", (error as Error).message)
    res.status(500).json({ message: "Sign-in is unavailable" })
  }
}

// The store an account belongs to is set by the platform, not by the buyer.
function noBuyerMetadata(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  for (const body of [req.body, req.validatedBody]) {
    if (body) delete (body as Record<string, unknown>).metadata
  }
  next()
}

// A cart's metadata becomes the order's: what the platform writes there about
// the money and the parcel is never taken from the buyer.
const RESERVED_ORDER_KEYS = ["payment", "return", "source", "buyer"]
function noReservedCartMetadata(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  for (const body of [req.body, req.validatedBody]) {
    const metadata = (body as { metadata?: Record<string, unknown> } | undefined)?.metadata
    if (metadata) {
      for (const key of RESERVED_ORDER_KEYS) delete metadata[key]
    }
  }
  next()
}

// Says on the cart which signed-in account is buying, for the order to join it.
async function signedInBuyer(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const auth = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } })
      .auth_context
    if (auth?.actor_type === "customer" && auth.actor_id) {
      const id = req.originalUrl.split("?")[0].split("/").filter(Boolean)[2]
      if (!id) {
        for (const body of [req.body, req.validatedBody] as (Record<string, any> | undefined)[]) {
          if (body) body.metadata = { ...body.metadata, buyer: auth.actor_id }
        }
      } else {
        const carts = req.scope.resolve(Modules.CART) as any
        const cart = await carts.retrieveCart(id, { select: ["id", "metadata"] })
        await carts.updateCarts(id, { metadata: { ...cart.metadata, buyer: auth.actor_id } })
      }
    }
  } catch (error) {
    console.error("[cart-buyer]", (error as Error).message)
  }
  next()
}

function notOffered(_req: MedusaRequest, res: MedusaResponse) {
  res.status(404).json({ message: "Not found" })
}

// A buyer's order list shows what was bought in this store.
async function ordersOfThisStore(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const client = await keyClient(req).catch(() => null)
  if (client?.sales_channel_id) {
    const filters = (req.filterableFields ??= {}) as Record<string, unknown>
    filters.sales_channel_id = [client.sales_channel_id]
  }
  next()
}

// --- Merchant scoping -------------------------------------------------------
// A "merchant" is an admin user bound to a tenant via user metadata
// client_id. Every /admin/* request of such a user is scoped to the tenant's
// sales channel: list reads get a forced sales_channel_id filter and detail
// reads/writes are checked against the tenant's channel.

type TenantContext = {
  clientId: string
  salesChannelId: string | null
  // Super-admin browsing a tenant: scoped views, but no route is denied.
  impersonated?: boolean
}

declare module "@medusajs/framework/http" {
  interface MedusaRequest {
    tenant_context?: TenantContext
  }
}

async function requestEmail(req: MedusaRequest): Promise<string | undefined> {
  const ctx = (req as unknown as {
    auth_context?: { actor_id?: string; actor_type?: string; app_metadata?: { email?: string }; user_metadata?: { email?: string } }
  }).auth_context
  const raw = ctx?.user_metadata?.email ?? ctx?.app_metadata?.email
  if (typeof raw === "string") {
    return raw.toLowerCase().trim()
  }
  if (!ctx?.actor_id || ctx.actor_type !== "user") {
    return undefined
  }
  try {
    const userModule = req.scope.resolve(Modules.USER) as {
      retrieveUser: (id: string) => Promise<{ email?: string } | null>
    }
    const user = await userModule.retrieveUser(ctx.actor_id)
    return user?.email?.toLowerCase().trim()
  } catch {
    return undefined
  }
}

async function resolveTenantContext(
  req: MedusaRequest
): Promise<TenantContext | null> {
  if (req.tenant_context) {
    return req.tenant_context
  }
  const authContext = (
    req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } }
  ).auth_context
  if (authContext?.actor_type !== "user" || !authContext.actor_id) {
    return null
  }
  const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)

    // God-mode: a super-admin sends x-admin-client: <id|slug> to operate
    // inside a tenant's scope (same filters as a merchant of that tenant).
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL?.toLowerCase().trim()
    const requested = req.headers["x-admin-client"]
    const target = Array.isArray(requested) ? requested[0] : requested
    if (target && superAdminEmail && (await requestEmail(req)) === superAdminEmail) {
      const clients = (await service.listClients(
        { id: target },
        {}
      )) as unknown as ClientRecord[]
      const client =
        clients[0] ??
        ((
          await service.listClients({ slug: target }, {})
        ) as unknown as ClientRecord[])[0]
      if (client) {
        req.tenant_context = {
          clientId: client.id,
          salesChannelId: client.sales_channel_id ?? null,
          impersonated: true,
        }
        return req.tenant_context
      }
    }

    const userModule = req.scope.resolve(Modules.USER) as {
      retrieveUser: (id: string) => Promise<{
        id: string
        metadata?: { client_id?: string } | null
      }>
    }
    const user = await userModule.retrieveUser(authContext.actor_id)
    const clientId = user?.metadata?.client_id
    if (!clientId) {
      return null
    }
    const clients = (await service.listClients(
      { id: clientId },
      {}
    )) as unknown as ClientRecord[]
    const client = clients[0]
    if (!client) {
      throw new Error("Merchant bound to an unknown tenant")
    }
    req.tenant_context = {
      clientId: client.id,
      salesChannelId: client.sales_channel_id ?? null,
    }
    return req.tenant_context
}

// Inventory scope: an item belongs to the merchant when every variant linked to
// it is a product of the merchant's sales channel. SKUs are not used: they are
// optional and can be identical from one store to another.
async function inventoryLinks(
  req: MedusaRequest,
  filters: Record<string, unknown>
): Promise<{ inventory_item_id: string; variant_id: string }[]> {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data } = await query.graph({
    entity: "product_variant_inventory_item",
    fields: ["inventory_item_id", "variant_id"],
    filters,
  })
  return data
}

async function scopeInventoryItems(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
  tenant: TenantContext,
  id: string | null
) {
  try {
    const productModule = req.scope.resolve(Modules.PRODUCT) as {
      listProductVariants: (
        filters: Record<string, unknown>,
        config?: { select?: string[]; take?: number | null }
      ) => Promise<{ id: string }[]>
    }
    const productIds = await channelProductIds(req.scope, [tenant.salesChannelId!])
    const own = new Set(
      productIds.length
        ? (
            await productModule.listProductVariants(
              { product_id: productIds },
              { select: ["id"], take: null }
            )
          ).map((v) => v.id)
        : []
    )

    if (!id) {
      // Collection: reads limited to the merchant's items; inventory items are
      // created through products, not directly.
      if (req.method !== "GET") {
        res
          .status(403)
          .json({ message: "Inventory items are managed through products" })
        return
      }
      const links = own.size
        ? await inventoryLinks(req, { variant_id: [...own] })
        : []
      req.query.id = links.length
        ? links.map((l) => l.inventory_item_id)
        : ["__no_tenant_item__"]
      next()
      return
    }

    const links = await inventoryLinks(req, { inventory_item_id: id })
    if (!links.length || !links.every((l) => own.has(l.variant_id))) {
      res.status(403).json({ message: "Inventory item outside your products" })
      return
    }
    next()
  } catch {
    res.status(500).json({ message: "Tenant scoping failed" })
  }
}

// Stock locations: each tenant gets a dedicated warehouse at provisioning
// (stored in client config). Merchants read only their own — listing other
// tenants' locations would leak the shop roster — and never create or edit.
async function scopeStockLocations(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
  tenant: TenantContext,
  id: string | null
) {  if (req.method !== "GET") {
    res
      .status(403)
      .json({ message: "Stock locations are managed by the platform" })
    return
  }

  try {
    const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
    const clients = (await service.listClients(
      { id: tenant.clientId },
      {}
    )) as unknown as ClientRecord[]
    const locationId = (
      clients[0]?.config as { stock_location_id?: string } | undefined
    )?.stock_location_id

        if (!id) {
      req.query.id = [locationId ?? "__no_tenant_location__"]
      next()
      return
    }
    if (!locationId || id !== locationId) {
      res.status(403).json({ message: "Location outside your store" })
      return
    }
    next()
  } catch {
    res.status(500).json({ message: "Tenant scoping failed" })
  }
}


// Shipping options: a merchant needs to read the delivery choices created for
// their own shop when fulfilling an order, never another shop's options.
async function scopeShippingOptions(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
  tenant: TenantContext,
  id: string | null
) {
  if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS") {
    res.status(403).json({ message: "Shipping options are managed by the platform" })
    return
  }

  try {
    const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
    const clients = (await service.listClients(
      { id: tenant.clientId },
      {}
    )) as unknown as ClientRecord[]
    const config = (clients[0]?.config ?? {}) as {
      shipping_option_id?: string
      international_option_id?: string
    }
    const own = [config.shipping_option_id, config.international_option_id].filter(
      (value): value is string => !!value
    )

    if (!id) {
      req.query.id = own.length ? own : ["__no_tenant_shipping_option__"]
      next()
      return
    }
    if (!own.includes(id)) {
      res.status(403).json({ message: "Shipping option outside your store" })
      return
    }
    next()
  } catch {
    res.status(500).json({ message: "Tenant scoping failed" })
  }
}

const forbid = (res: MedusaResponse, message: string) => {
  res.status(403).json({ message })
}

// Single guard for /admin/*: resolves the tenant, then applies the merchant
// policy. Any failure denies the request.
async function merchantGuard(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    const tenant = await resolveTenantContext(req)
    if (!tenant) {
      next()
      return
    }

    const { rule, id } = classifyAdminRoute(req.method, req.originalUrl)
    if (rule === "deny") {
      if (tenant.impersonated) {
        next()
        return
      }
      forbid(res, "Reserved for the platform administrator")
      return
    }
    if (rule === "no-notifications") {
      if (tenant.impersonated) {
        next()
        return
      }
      res.json({ notifications: [], count: 0, offset: 0, limit: 20 })
      return
    }
    if (rule === "allow") {
      const path = req.originalUrl.split("?")[0].toLowerCase()
      if (
        path === "/admin/users/me" &&
        !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        "metadata" in ((req.body ?? {}) as Record<string, unknown>)
      ) {
        forbid(res, "Profile metadata is managed by the platform")
        return
      }
      if (!tenant.salesChannelId && !tenant.impersonated) {
        // Analytics and friends would otherwise be unfiltered.
        if (req.originalUrl.toLowerCase().startsWith("/admin/analytics")) {
          forbid(res, "No sales channel for this store")
          return
        }
      }
      next()
      return
    }
    if (rule === "stock") {
      await scopeStockLocations(req, res, next, tenant, id)
      return
    }
    if (rule === "shipping-options") {
      await scopeShippingOptions(req, res, next, tenant, id)
      return
    }
    if (!tenant.salesChannelId) {
      forbid(res, "No sales channel for this store")
      return
    }
    const channel = tenant.salesChannelId

    if (rule === "products") {
      if (req.method === "POST") {
        const body = req.body as { sales_channels?: { id: string }[] }
        // A merchant can never publish into another store's channel.
        if (body && (!id || body.sales_channels)) {
          body.sales_channels = [{ id: channel }]
        }
        // Without a shipping profile a product cannot be delivered.
        const product = req.body as { shipping_profile_id?: string }
        if (!id && product && !product.shipping_profile_id) {
          const fulfillment = req.scope.resolve(Modules.FULFILLMENT) as any
          const [profile] = await fulfillment.listShippingProfiles({ type: "default" })
          if (profile) product.shipping_profile_id = profile.id
        }
      }
      if (!id) {
        if (req.method === "GET") {
          req.query.sales_channel_id = [channel]
        }
      } else if (!(await channelProductIds(req.scope, [channel], [id])).length) {
        forbid(res, "Product outside your sales channel")
        return
      }
    } else if (rule === "orders") {
      if (!id) {
        if (req.method !== "GET") {
          forbid(res, "Reserved for the platform administrator")
          return
        }
        req.query.sales_channel_id = [channel]
      } else {
        const orderModule = req.scope.resolve(Modules.ORDER) as {
          retrieveOrder: (id: string) => Promise<{
            sales_channel_id?: string | null
            metadata?: { payment?: { paid?: unknown } } | null
          }>
        }
        const order = await orderModule.retrieveOrder(id).catch(() => null)
        if (!order || order.sales_channel_id !== channel) {
          forbid(res, "Order outside your sales channel")
          return
        }
        const parts = req.originalUrl.split("?")[0].split("/").filter(Boolean)
        if (
          req.method === "POST" &&
          parts[3]?.toLowerCase() === "cancel" &&
          order.metadata?.payment?.paid
        ) {
          forbid(res, "Refund the external payment before canceling this order")
          return
        }
      }
    } else if (rule === "reviews" && id) {
      const reviews = req.scope.resolve<ReviewModuleService>(REVIEW_MODULE)
      const [review] = await reviews.listReviews({ id }, { take: 1 })
      if (
        !review ||
        !(await channelProductIds(req.scope, [channel], [review.product_id])).length
      ) {
        forbid(res, "Review outside your store")
        return
      }
    } else if (rule === "inventory") {
      await scopeInventoryItems(req, res, next, tenant, id)
      return
    }
    next()
  } catch (error) {
    console.error("[merchant-guard]", (error as Error).message)
    res.status(500).json({ message: "Tenant scoping failed" })
  }
}

// Structured error log for every 5xx — readable in the backend container logs.
// Function matcher so it applies to all routes (store, admin, auth, feeds).
function errorLogger(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const start = Date.now()
  res.on("finish", () => {
    if (res.statusCode >= 500) {
      console.error(
        JSON.stringify({
          level: "error",
          type: "http.5xx",
          method: req.method,
          path: req.originalUrl ?? req.url,
          status: res.statusCode,
          durationMs: Date.now() - start,
        })
      )
    }
  })
  next()
}

// Uploaded files are served from the admin's own origin: a merchant sends
// pictures only, never a page or a script.
function imagesOnlyForMerchants(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const files = ((req as unknown as { files?: { mimetype: string; buffer?: Buffer }[] }).files ?? [])
  if (
    req.tenant_context &&
    !files.every(isValidImageUpload)
  ) {
    res.status(400).json({ message: "Only valid JPEG, PNG, WebP or GIF pictures" })
    return
  }
  next()
}

export default defineMiddlewares({
  routes: [
    {
      matcher: /.*/,
      middlewares: [errorLogger],
    },
    {
      matcher: "/admin/*",
      middlewares: [authenticate("user", ["session", "bearer"]), merchantGuard],
    },
    {
      method: "POST",
      matcher: "/admin/uploads",
      middlewares: [imagesOnlyForMerchants],
    },
    {
      matcher: "/auth/*",
      middlewares: [
        createIpRateLimiter({ windowMs: 60_000, max: 10, prefix: "auth" }),
      ],
    },
    {
      method: "POST",
      matcher: "/auth/customer/emailpass*",
      middlewares: [buyerIdentifier],
    },
    {
      matcher: "/store/customers*",
      middlewares: [
        authenticate("customer", ["session", "bearer"], {
          allowUnauthenticated: true,
          allowUnregistered: true,
        }),
        buyerOfThisStore,
      ],
    },
    {
      method: "POST",
      matcher: "/store/customers*",
      middlewares: [noBuyerMetadata],
    },
    {
      matcher: "/store/orders*",
      middlewares: [
        authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }),
        buyerOfThisStore,
      ],
    },
    {
      method: "GET",
      matcher: "/store/orders",
      middlewares: [ordersOfThisStore],
    },
    {
      matcher: "/store/carts*",
      middlewares: [
        authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }),
        buyerOfThisStore,
      ],
    },
    {
      method: "POST",
      matcher: "/store/carts*",
      middlewares: [noReservedCartMetadata, signedInBuyer],
    },
    {
      matcher: "/store/shop-returns*",
      middlewares: [
        authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }),
        buyerOfThisStore,
        createIpRateLimiter({ windowMs: 60_000, max: 30, prefix: "returns" }),
      ],
    },
    {
      method: "POST",
      matcher: "/store/shop-returns/link",
      middlewares: [createIpRateLimiter({ windowMs: 3_600_000, max: 10, prefix: "return-link" })],
    },
    // Core routes the stores do not use: a pending transfer would block the
      // bookkeeping of a refund, and returns go through the store's own route.
    {
      matcher: "/store/orders/:id/transfer*",
      middlewares: [notOffered],
    },
    {
      matcher: "/store/returns*",
      middlewares: [notOffered],
    },
    {
      matcher: "/activate",
      middlewares: [
        createIpRateLimiter({ windowMs: 60_000, max: 20, prefix: "activate" }),
      ],
    },
    {
      matcher: "/agent/*",
      middlewares: [
        createIpRateLimiter({ windowMs: 60_000, max: 60, prefix: "agent" }),
      ],
    },
    {
      matcher: "/store/*",
      middlewares: [activeTenantGuard],
    },
    {
      matcher: "/store/carts*",
      middlewares: [
        createIpRateLimiter({ windowMs: 60_000, max: 60, prefix: "carts" }),
      ],
    },
    {
      method: "POST",
      matcher: "/store/reviews",
      middlewares: [
        // A signed-in buyer can get the "verified purchase" mention.
        authenticate("customer", ["bearer"], { allowUnauthenticated: true }),
        createIpRateLimiter({ windowMs: 60_000, max: 30, prefix: "reviews" }),
      ],
    },
    {
      matcher: "/store/search",
      middlewares: [
        createIpRateLimiter({ windowMs: 60_000, max: 60, prefix: "search" }),
      ],
    },
    {
      matcher: "/pay*",
      middlewares: [createIpRateLimiter({ windowMs: 60_000, max: 30, prefix: "pay" })],
    },
    {
      matcher: "/shop-pay*",
      middlewares: [createIpRateLimiter({ windowMs: 60_000, max: 60, prefix: "shop-pay" })],
    },
    {
      matcher: "/billing*",
      middlewares: [createIpRateLimiter({ windowMs: 60_000, max: 30, prefix: "billing" })],
    },
    {
      matcher: "/confirm",
      middlewares: [
        createIpRateLimiter({ windowMs: 60_000, max: 20, prefix: "confirm" }),
      ],
    },
    {
      method: "POST",
      matcher: "/store/onboarding",
      middlewares: [
        createIpRateLimiter({ windowMs: 3_600_000, max: 5, prefix: "onboarding" }),
      ],
    },
    {
      method: "POST",
      matcher: "/store/payment-collections/*/payment-sessions",
      middlewares: [
        async (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
          const providerId = (req.body as { provider_id?: string })?.provider_id
          // A store's own methods all complete the order first, then collect.
          const client = await resolveRequestClient(req).catch(() => null)
          const offered = client
            ? Object.values((await paymentSettings(req.scope, client.id)).settings)
            : []
          if (
            providerId === "pp_system_default" &&
            process.env.MANUAL_PAYMENT_ENABLED !== "true" &&
            !offered.some((value) => value === true)
          ) {
            res
              .status(403)
              .json({ message: "Manual payment is disabled for this store" })
            return
          }
          next()
        },
      ],
    },
  ],
})
