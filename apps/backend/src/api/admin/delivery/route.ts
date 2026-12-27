import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { setDeliveryFee } from "../../../utils/market"
import { syncPrices } from "../../../utils/sync-prices"
import { EU_STANDARD_RATES, formatTaxRates, parseTaxRates } from "../../../utils/tax"
import { updateClientWorkflow } from "../../../workflows/update-client"
import { requireUser, tenantClient } from "../utils"

const amount = z.number().min(0).max(10_000_000)
const schema = z.object({
  fee: amount,
  international_fee: amount.optional(),
  rates: z.record(z.string(), z.number().positive().max(1_000_000)).optional(),
  tax_rate: z.number().min(0).max(100).optional(),
  tax_name: z.string().max(20).optional(),
  tax_rates: z.string().max(1000).optional(),
})

async function storeDelivery(req: MedusaRequest, res: MedusaResponse) {
  const client = await tenantClient(req)
  const config = (client?.config ?? {}) as Record<string, any>
  if (!client || !config.shipping_option_id) {
    res.status(404).json({ error: "No delivery option for this store" })
    return null
  }
  return { client, config }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const store = await storeDelivery(req, res)
  if (!store) return
  res.json({
    fee: store.config.deliveryFee ?? 0,
    international_fee: store.config.international_option_id
      ? (store.config.internationalFee ?? 0)
      : null,
    currency: store.config.defaultCurrency,
    rates: store.config.rates ?? {},
    tax_rate: store.config.taxRate ?? 0,
    tax_name: store.config.taxName ?? "",
    tax_rates: formatTaxRates(store.config.taxRates),
    eu_rates: formatTaxRates(EU_STANDARD_RATES),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!requireUser(req, res)) return
  const body = schema.safeParse(req.body)
  if (!body.success) {
    res.status(400).json({ error: "Invalid fee" })
    return
  }
  const store = await storeDelivery(req, res)
  if (!store) return
  const { client, config } = store
  const taxRates =
    body.data.tax_rates === undefined ? undefined : parseTaxRates(body.data.tax_rates)
  if (taxRates === null) {
    res.status(400).json({ error: "Invalid tax rates, expected FR=20, DE=19" })
    return
  }
  // Only the store's existing extra currencies can have their rate changed.
  const rates: Record<string, number> = { ...(config.rates ?? {}) }
  for (const code of Object.keys(rates)) {
    rates[code] = body.data.rates?.[code] ?? rates[code]
  }
  const main = config.defaultCurrency
  await setDeliveryFee(req.scope, config.shipping_option_id, main, body.data.fee, rates)
  const abroad = body.data.international_fee ?? config.internationalFee
  if (abroad !== undefined && config.international_option_id) {
    await setDeliveryFee(req.scope, config.international_option_id, main, abroad, rates)
  }
  await updateClientWorkflow(req.scope).run({
    input: {
      id: client.id,
      config: {
        ...config,
        rates,
        deliveryFee: body.data.fee,
        ...(abroad !== undefined ? { internationalFee: abroad } : {}),
        ...(body.data.tax_rate !== undefined ? { taxRate: body.data.tax_rate } : {}),
        ...(taxRates ? { taxRates } : {}),
        ...(body.data.tax_name !== undefined ? { taxName: body.data.tax_name } : {}),
      },
    },
  })
  if (body.data.rates) {
    await syncPrices(req.scope, { salesChannelId: client.sales_channel_id! })
  }
  res.json({ success: true })
}
