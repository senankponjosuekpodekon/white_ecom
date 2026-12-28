import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { adminStore } from "../../../utils/shop-admin"

// The people who ordered from this store, and only them.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const orders = req.scope.resolve(Modules.ORDER) as any
  const data = await orders.listOrders(
    { sales_channel_id: store.channel },
    {
      // Totals are computed from the lines, so they have to be loaded.
      select: ["id", "email", "created_at", "total", "currency_code"],
      relations: [
        "shipping_address",
        "items",
        "items.tax_lines",
        "items.adjustments",
        "shipping_methods",
        "shipping_methods.tax_lines",
        "shipping_methods.adjustments",
      ],
      take: 2000,
      order: { created_at: "DESC" },
    }
  )
  const customers = new Map<string, any>()
  for (const order of data) {
    if (!order.email) continue
    const known = customers.get(order.email) ?? {
      email: order.email,
      name: [order.shipping_address?.first_name, order.shipping_address?.last_name]
        .filter(Boolean)
        .join(" "),
      phone: order.shipping_address?.phone ?? "",
      country: order.shipping_address?.country_code?.toUpperCase() ?? "",
      orders: 0,
      spent: {} as Record<string, number>,
      last: order.created_at,
    }
    known.orders += 1
    known.spent[order.currency_code] =
      (known.spent[order.currency_code] ?? 0) + Number(order.total)
    customers.set(order.email, known)
  }
  res.json({ lang: store.lang, customers: [...customers.values()] })
}
