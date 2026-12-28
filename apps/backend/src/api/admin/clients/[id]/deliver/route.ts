import { z } from "@medusajs/framework/zod"
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { createUserAccountWorkflow } from "@medusajs/medusa/core-flows"
import { CLIENT_MODULE } from "../../../../../modules/client"
import type ClientModuleService from "../../../../../modules/client/service"
import type { ClientRecord } from "../../../../../utils/client-resolver"
import { requireSuperAdmin } from "../../../utils"
import { provisionClientWorkflow } from "../../../../../workflows/provision-client"
import { storefrontProject } from "../../../../../utils/tenancy"
import { setupStoreMarket } from "../../../../../utils/store-market"
import { updateClientWorkflow } from "../../../../../workflows/update-client"
import { assignClientProductsWorkflow } from "../../../../../workflows/assign-client-products"
import { cloneClientProductsWorkflow } from "../../../../../workflows/clone-client-products"
import { addVercelDomain, vercelDomainConfigured } from "../../../../../utils/vercel"
import { inviteMerchant } from "../../../../../utils/invite"
import { generateClientContentWorkflow } from "../../../../../workflows/generate-client-content"
import { deliveryState, updateDelivery } from "../../../../../utils/deliver-store"
import { setupFee } from "../../../../../utils/payments"

const deliverSchema = z.object({
  products: z
    .object({
      product_ids: z.array(z.string()).optional(),
      collection_id: z.string().optional(),
      category_id: z.string().optional(),
      mode: z.enum(["link", "clone"]).optional(),
    })
    .refine(
      (d) => d.product_ids?.length || d.collection_id || d.category_id,
      { message: "Provide product_ids, collection_id or category_id" }
    )
    .optional(),
  member: z
    .object({
      email: z.string().email(),
      password: z.string().min(8),
      first_name: z.string().optional(),
      last_name: z.string().optional(),
    })
    .optional(),
  domain: z
    .string()
    .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i, "Invalid domain")
    .transform((d) => d.toLowerCase().trim())
    .optional(),
  config: z.record(z.string(), z.unknown()).optional(),
  content: z.record(z.string(), z.unknown()).optional(),
  generate_content: z.boolean().optional(),
  waive_setup_fee: z.boolean().optional(),
})

// POST /admin/clients/:id/deliver
// Turnkey boutique delivery in a single call: provisions the tenant when not
// already active, merges brand config/content, fills the storefront with the
// niche products (link or clone), creates the merchant account and registers
// the custom domain. Each step reports its own outcome so a partial failure
// never leaves the client half-built silently.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!(await requireSuperAdmin(req, res))) {
    return
  }

  const parse = deliverSchema.safeParse(req.body)
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body", issues: parse.error.issues })
    return
  }
  const { products, member, domain, config, content, generate_content, waive_setup_fee } =
    parse.data

  const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
  const clients = (await service.listClients(
    { id: req.params.id },
    {}
  )) as unknown as ClientRecord[]
  let client = clients[0]
  if (!client) {
    res.status(404).json({ error: "Client not found" })
    return
  }

  const steps: Record<string, unknown> = {}
  const delivery = deliveryState(client)
  if (client.status !== "active" && setupFee() > 0 && !delivery.paidAt && !delivery.waivedAt) {
    if (!waive_setup_fee) {
      res.status(402).json({
        error: "Setup fee unpaid; record a payment or explicitly waive it",
        code: "setup_fee_unpaid",
      })
      return
    }
    const now = new Date().toISOString()
    await updateDelivery(req.scope, client.id, {
      waivedAt: now,
      confirmedAt: delivery.confirmedAt ?? now,
      paymentMethod: "waived",
    })
    steps["setup_fee"] = "waived"
  }

  if (client.status !== "active") {
    try {
      await provisionClientWorkflow(req.scope).run({
        input: {
          slug: client.slug,
          name: client.name ?? client.slug,
          contactEmail: client.contact_email ?? undefined,
          domains: client.domains ?? [],
          config,
          content,
        },
      })
      steps["provision"] = "done"
    } catch (error) {
      res.status(500).json({
        error: `Provisioning failed: ${(error as Error).message}`,
        steps,
      })
      return
    }
  } else {
    const current = (client.config ?? {}) as Record<string, any>
    if (!current.shipping_option_id && current.stock_location_id) {
      try {
        await setupStoreMarket(req.scope, {
          clientId: client.id,
          slug: client.slug,
          stockLocationId: current.stock_location_id,
        })
        steps["market"] = "done"
      } catch (error) {
        steps["market"] = { error: (error as Error).message }
      }
      ;[client] = (await service.listClients(
        { id: client.id },
        {}
      )) as unknown as ClientRecord[]
    }
  }
  if (client.status === "active" && (config || content)) {
    await updateClientWorkflow(req.scope).run({
      input: {
        id: client.id,
        ...(config
          ? { config: { ...(client.config ?? {}), ...config } }
          : {}),
        ...(content
          ? { content: { ...(client.content ?? {}), ...content } }
          : {}),
      },
    })
  }

  const refreshed = (await service.listClients(
    { id: client.id },
    {}
  )) as unknown as ClientRecord[]
  client = refreshed[0]

  if (generate_content !== false) {
    try {
      const { result } = await generateClientContentWorkflow(req.scope).run({
        input: { clientId: client.id },
      })
      steps["ai_content"] =
        result.written.length > 0
          ? { written: result.written }
          : "skipped (no AI provider configured)"
    } catch (error) {
      steps["ai_content"] = { error: (error as Error).message }
    }
  }

  if (products) {
    const productModule = req.scope.resolve(Modules.PRODUCT) as {
      listProducts: (
        filters: Record<string, unknown>,
        cfg?: { select?: string[] }
      ) => Promise<{ id: string }[]>
    }
    let ids = products.product_ids ?? []
    if (!ids.length) {
      const filters: Record<string, unknown> = {}
      if (products.collection_id) {
        filters["collection_id"] = products.collection_id
      }
      if (products.category_id) {
        filters["categories"] = { id: products.category_id }
      }
      const found = await productModule.listProducts(filters, {
        select: ["id"],
      })
      ids = found.map((p) => p.id)
    }
    if (!ids.length) {
      steps["products"] = { error: "No products matched" }
    } else {
      try {
        if (products.mode === "clone") {
          const { result } = await cloneClientProductsWorkflow(req.scope).run(
            { input: { clientId: client.id, productIds: ids } }
          )
          steps["products"] = { mode: "clone", cloned: result.cloned }
        } else {
          const { result } = await assignClientProductsWorkflow(
            req.scope
          ).run({ input: { clientId: client.id, productIds: ids } })
          steps["products"] = {
            mode: "link",
            assigned: result.linked.length,
            skipped: result.skipped,
          }
        }
      } catch (error) {
        steps["products"] = { error: (error as Error).message }
      }
    }
  }

  if (member) {
    const authModule = req.scope.resolve(Modules.AUTH) as {
      register: (
        provider: string,
        data: { body: { email: string; password: string }; authScope: string }
      ) => Promise<{
        success: boolean
        error?: string
        authIdentity?: { id: string }
      }>
    }
    const registration = await authModule.register("emailpass", {
      body: { email: member.email, password: member.password },
      authScope: "user",
    })
    if (!registration.success || !registration.authIdentity) {
      steps["member"] = {
        error: registration.error ?? "Could not register the merchant",
      }
    } else {
      try {
        const { result: user } = await createUserAccountWorkflow(
          req.scope
        ).run({
          input: {
            authIdentityId: registration.authIdentity.id,
            userData: {
              email: member.email,
              first_name: member.first_name,
              last_name: member.last_name,
              metadata: { client_id: client.id },
            },
          },
        })
        steps["member"] = { id: user.id, email: user.email }
      } catch (error) {
        steps["member"] = { error: (error as Error).message }
      }
    }
  }

  // The merchant gets their access by email; no password changes hands.
  if (!member && client.contact_email) {
    try {
      const users = req.scope.resolve(Modules.USER) as any
      const [existing] = await users.listUsers({ email: client.contact_email })
      steps["access"] =
        existing && !existing.metadata?.activation
          ? "already active"
          : await inviteMerchant(req.scope, client, client.contact_email)
    } catch (error) {
      steps["access"] = { error: (error as Error).message }
    }
  }

  if (domain) {
    try {
      if (vercelDomainConfigured() && client.storefront_url) {
        await addVercelDomain(storefrontProject(client.slug), domain)
      }
      const domains = Array.from(
        new Set([...(client.domains ?? []), domain])
      )
      await updateClientWorkflow(req.scope).run({
        input: { id: client.id, domains },
      })
      steps["domain"] = {
        domain,
        dns: { type: "CNAME", name: domain, value: "cname.vercel-dns.com" },
      }
    } catch (error) {
      steps["domain"] = { error: (error as Error).message }
    }
  }

  const final = (await service.listClients(
    { id: client.id },
    {}
  )) as unknown as ClientRecord[]

  const failed = Object.entries(steps)
    .filter(([, value]) => typeof value === "object" && value !== null && "error" in value)
    .map(([name]) => name)

  res.json({ success: failed.length === 0, failed, client: final[0], steps })
}
