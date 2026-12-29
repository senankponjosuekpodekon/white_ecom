import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

export type StoreCustomer = {
  email: string
  name: string
  phone: string
  country: string
  orders: number
  spent: Record<string, number>
  last: string
}

/** The people who ordered from one store. */
export async function storeCustomers(
  container: MedusaContainer,
  channel: string
): Promise<StoreCustomer[]> {
  const orders = container.resolve(Modules.ORDER) as any
  const data: any[] = []
  for (let skip = 0; ; skip += 500) {
    const page = await orders.listOrders(
      { sales_channel_id: channel },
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
        skip,
        take: 500,
        order: { created_at: "DESC" },
      }
    )
    data.push(...page)
    if (page.length < 500) break
  }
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
  return [...customers.values()]
}
