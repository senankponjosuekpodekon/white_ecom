import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { adminStore } from "../../../utils/shop-admin"
import {
  createGroup,
  createSale,
  deleteGroup,
  deleteSale,
  listGroups,
  listSales,
  setMember,
} from "../../../utils/shop-sales"
import { storeCatalog } from "../../../utils/store-catalog"

const date = z.string().datetime().optional()

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_sale"),
    title: z.string().trim().min(1).max(100),
    percent: z.number().min(1).max(90),
    product_ids: z.array(z.string()).max(500),
    starts_at: date,
    ends_at: date,
    group_id: z.string().optional(),
  }),
  z.object({ action: z.literal("delete_sale"), id: z.string() }),
  z.object({ action: z.literal("create_group"), name: z.string().trim().min(1).max(60) }),
  z.object({ action: z.literal("delete_group"), id: z.string() }),
  z.object({ action: z.literal("add_member"), group_id: z.string(), email: z.string().trim().email() }),
  z.object({ action: z.literal("remove_member"), group_id: z.string(), customer_id: z.string() }),
])

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const catalog = await storeCatalog(req.scope, store.channel)
  res.json({
    lang: store.lang,
    sales: await listSales(req.scope, store.client.id),
    groups: await listGroups(req.scope, store.client.id),
    products: catalog.map(({ id, title, shared }) => ({ id, title, shared })),
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const body = schema.safeParse(req.body)
  if (!body.success) {
    res.status(400).json({ error: "invalid" })
    return
  }
  const data = body.data
  const { client } = store
  const unknown = () => res.status(404).json({ error: "unknown" })
  try {
    if (data.action === "create_sale") {
      if (data.starts_at && data.ends_at && data.ends_at <= data.starts_at) {
        res.status(400).json({ error: "dates" })
        return
      }
      await createSale(req.scope, client, data)
    } else if (data.action === "delete_sale") {
      if (!(await deleteSale(req.scope, client.id, data.id))) return unknown()
    } else if (data.action === "create_group") {
      await createGroup(req.scope, client, data.name)
    } else if (data.action === "delete_group") {
      if (!(await deleteGroup(req.scope, client.id, data.id))) return unknown()
    } else {
      const result = await setMember(
        req.scope,
        client.id,
        data.group_id,
        data.action === "add_member" ? { email: data.email } : { customerId: data.customer_id },
        data.action === "add_member"
      )
      if (result !== "done") {
        res.status(404).json({ error: result })
        return
      }
    }
    res.json({ success: true })
  } catch (error) {
    const { message, type } = error as { message: string; type?: string }
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).warn(`[shop-prices] ${message}`)
    const expected =
      type === MedusaError.Types.NOT_ALLOWED || type === MedusaError.Types.DUPLICATE_ERROR
    res.status(expected ? 409 : 500).json({ error: expected ? message : "failed" })
  }
}
