import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { setDeliveryFee } from "../../../utils/market"
import { updateClientWorkflow } from "../../../workflows/update-client"
import { requireUser, tenantClient } from "../utils"

const amount = z.number().min(0).max(10_000_000)
const schema = z.object({ fee: amount, international_fee: amount.optional() })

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
  await setDeliveryFee(req.scope, config.shipping_option_id, config.defaultCurrency, body.data.fee)
  const abroad = body.data.international_fee
  if (abroad !== undefined && config.international_option_id) {
    await setDeliveryFee(req.scope, config.international_option_id, config.defaultCurrency, abroad)
  }
  await updateClientWorkflow(req.scope).run({
    input: {
      id: client.id,
      config: {
        ...config,
        deliveryFee: body.data.fee,
        ...(abroad !== undefined ? { internationalFee: abroad } : {}),
      },
    },
  })
  res.json({ success: true })
}
