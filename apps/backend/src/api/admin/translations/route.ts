import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import { z } from "@medusajs/framework/zod"
import { checkRateLimit, generate, getUserId, resolveProvider } from "../../../utils/ai"
import {
  missingLanguages,
  productTexts,
  readTranslation,
  translationPrompt,
} from "../../../utils/translations"
import { requireUser, tenantClient } from "../utils"

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("propose"), productId: z.string(), language: z.string().length(2) }),
  z.object({
    action: z.literal("save"),
    productId: z.string(),
    language: z.string().length(2),
    title: z.string().min(1).max(200),
    description: z.string().max(5000),
  }),
])

type Product = {
  id: string
  title: string
  description: string | null
  metadata: Record<string, unknown> | null
}

async function store(req: MedusaRequest, res: MedusaResponse) {
  const client = await tenantClient(req)
  if (!client?.sales_channel_id) {
    res.status(404).json({ error: "No store for this account" })
    return null
  }
  const config = (client.config ?? {}) as Record<string, any>
  const written: string = config.defaultLanguage ?? "en"
  const languages = ((config.supportedLanguages ?? []) as string[]).filter((l) => l !== written)
  return { client, config, written, languages }
}

async function storeProducts(req: MedusaRequest, salesChannelId: string, id?: string) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as any
  if (id) {
    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "title", "description", "metadata"],
      filters: { sales_channels: { id: salesChannelId }, id },
      pagination: { take: 1, skip: 0 },
    })
    return data as Product[]
  }
  const products: Product[] = []
  const take = 500
  for (let skip = 0; ; skip += take) {
    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "title", "description", "metadata"],
      filters: { sales_channels: { id: salesChannelId } },
      pagination: { take, skip },
    })
    products.push(...(data as Product[]))
    if (data.length < take) break
  }
  return products
}

/** What is still missing, product by product. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const current = await store(req, res)
  if (!current) return
  const products = await storeProducts(req, current.client.sales_channel_id!)
  res.json({
    written: current.written,
    assistant: resolveProvider() !== "none",
    products: products
      .map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description ?? "",
        missing: missingLanguages(current.languages, current.written, p.metadata),
      }))
      .filter((p) => p.missing.length),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const body = schema.safeParse(req.body)
  if (!body.success) {
    res.status(400).json({ error: "Invalid request" })
    return
  }
  const current = await store(req, res)
  if (!current) return
  const { data } = body
  // The id is only looked up among this store's products.
  const [product] = await storeProducts(req, current.client.sales_channel_id!, data.productId)
  if (!product || !current.languages.includes(data.language)) {
    res.status(404).json({ error: "Product or language not found" })
    return
  }

  if (data.action === "save") {
    const locking = req.scope.resolve(Modules.LOCKING) as {
      execute?: (key: string, work: () => Promise<void>, args?: { timeout?: number }) => Promise<void>
    }
    const write = async () => {
      const [fresh] = await storeProducts(req, current.client.sales_channel_id!, data.productId)
      if (!fresh) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product not found")
      await updateProductsWorkflow(req.scope).run({
        input: {
          products: [
            {
              id: product.id,
              metadata: {
                ...(fresh.metadata ?? {}),
                i18n: {
                  ...productTexts(fresh.metadata),
                  [data.language]: { title: data.title, description: data.description },
                },
              },
            },
          ],
        },
      })
    }
    if (locking.execute) {
      await locking.execute(`product-translation:${product.id}`, write, { timeout: 120 })
    } else {
      await write()
    }
    res.json({ success: true })
    return
  }

  const provider = resolveProvider()
  if (provider === "none") {
    res.status(400).json({ code: "noAssistant", error: "No assistant configured: type the translation." })
    return
  }
  if (!(await checkRateLimit(getUserId(req)))) {
    res.status(429).json({ code: "wait", error: "Please wait a few seconds." })
    return
  }
  const { system, prompt } = translationPrompt(
    { title: product.title, description: product.description ?? "" },
    {
      language: data.language,
      from: current.written,
      country: current.config.country,
      niche: current.config.niche,
    }
  )
  const proposal = readTranslation(await generate(provider, prompt, system, 2000).catch(() => ""))
  if (!proposal) {
    res.status(502).json({ code: "unavailableProposal", error: "Suggestion unavailable, please try again." })
    return
  }
  res.json({ proposal })
}
