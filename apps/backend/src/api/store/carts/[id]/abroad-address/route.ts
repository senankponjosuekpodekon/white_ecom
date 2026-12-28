import { z } from "@medusajs/framework/zod"
import { MedusaRequest, MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { resolveRequestClient } from "../../../../../utils/client-resolver"

const address = z.object({
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  address_1: z.string().max(200),
  city: z.string().max(100),
  postal_code: z.string().max(20).optional(),
  country_code: z.string().length(2),
  phone: z.string().max(40).optional(),
})
const schema = z.object({ email: z.string().email(), shipping_address: address })

// Medusa ties a country to a single currency region, so a cart cannot take an
// address outside its region. Stores that ship worldwide record it here; the
// delivery zone then decides the price.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = schema.safeParse(req.body)
  const client = await resolveRequestClient(req)
  if (!body.success || !client) {
    res.status(400).json({ message: "Invalid address" })
    return
  }
  const country = body.data.shipping_address.country_code.toLowerCase()
  const config = (client.config ?? {}) as { shipCountries?: string[] }

  const carts = req.scope.resolve(Modules.CART) as any
  const [cart] = await carts.listCarts({ id: req.params.id }, { take: 1 })
  const channels =
    (req as MedusaStoreRequest).publishable_key_context?.sales_channel_ids ?? []
  if (!cart || cart.completed_at || !channels.includes(cart.sales_channel_id)) {
    res.status(404).json({ message: "Cart not found" })
    return
  }
  if (!config.shipCountries?.includes(country)) {
    res.status(400).json({ message: "This store does not ship to that country" })
    return
  }

  const shipping_address = { ...body.data.shipping_address, country_code: country }
  await carts.updateCarts([
    {
      id: cart.id,
      email: body.data.email,
      shipping_address,
      billing_address: shipping_address,
    },
  ])
  res.json({ success: true })
}
