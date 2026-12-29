import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { keyClient } from "../../../../utils/buyer-accounts"
import { sendReturnLink } from "../../../../utils/returns"

const schema = z.object({
  number: z.coerce.number().int().positive(),
  email: z.string().trim().toLowerCase().email(),
  locale: z.enum(["fr", "en", "de", "es", "pt"]).default("en"),
})

// Same answer whether the order exists or not: the link only goes to the
// address the order was placed with.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = schema.safeParse(req.body)
  const client = await keyClient(req)
  if (!body.success || !client?.sales_channel_id) {
    res.status(400).json({ error: "invalid" })
    return
  }
  const orders = req.scope.resolve(Modules.ORDER) as any
  const [order] = await orders.listOrders(
    { display_id: body.data.number, sales_channel_id: client.sales_channel_id },
    { select: ["id", "email", "display_id"], take: 1 }
  )
  if (order?.email?.toLowerCase() === body.data.email) {
    await sendReturnLink(req.scope, client, { id: order.id, email: order.email, displayId: order.display_id }, body.data.locale!)
  }
  res.json({ sent: true })
}
