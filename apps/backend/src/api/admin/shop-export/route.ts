import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { toCsv } from "../../../utils/csv"
import { adminStore } from "../../../utils/shop-admin"
import { storeCatalog } from "../../../utils/store-catalog"
import { storeCustomers } from "../../../utils/store-customers"

const PAGE = 500

async function orderRows(req: MedusaRequest, channel: string) {
  const orders = req.scope.resolve(Modules.ORDER) as any
  const rows: unknown[][] = []
  for (let skip = 0; ; skip += PAGE) {
    const page = await orders.listOrders(
      { sales_channel_id: channel },
      {
        select: ["id", "display_id", "created_at", "status", "email", "currency_code", "total", "metadata"],
        relations: [
          "shipping_address", "items", "items.tax_lines", "items.adjustments",
          "shipping_methods", "shipping_methods.tax_lines", "shipping_methods.adjustments",
        ],
        skip,
        take: PAGE,
        order: { created_at: "DESC" },
      }
    )
    for (const order of page) {
      const address = order.shipping_address ?? {}
      const payment = order.metadata?.payment ?? {}
      rows.push([
        order.display_id,
        new Date(order.created_at).toISOString(),
        order.status,
        payment.paid ? "paid" : "unpaid",
        payment.paid?.method ?? payment.method ?? "",
        order.email,
        [address.first_name, address.last_name].filter(Boolean).join(" "),
        address.phone,
        [address.address_1, address.postal_code, address.city].filter(Boolean).join(" "),
        address.country_code?.toUpperCase(),
        (order.items ?? [])
          .map((i: any) => `${Number(i.quantity)} x ${i.product_title ?? i.title}`)
          .join(" | "),
        Number(order.total),
        order.currency_code.toUpperCase(),
      ])
    }
    if (page.length < PAGE) return rows
  }
}

// The store's own data, to keep or to open in a spreadsheet.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const store = await adminStore(req, res)
  if (!store) return
  const type = String(req.query.type ?? "")
  let csv: string
  if (type === "orders") {
    csv = toCsv(
      ["number", "date", "status", "payment", "method", "email", "name", "phone", "address", "country", "items", "total", "currency"],
      await orderRows(req, store.channel)
    )
  } else if (type === "products") {
    const catalog = await storeCatalog(req.scope, store.channel)
    csv = toCsv(
      ["product", "variant", "price", "currency"],
      catalog.flatMap((product) =>
        product.variants.flatMap((variant) =>
          variant.prices.map((price) => [product.title, variant.title, price.amount, price.currency_code.toUpperCase()])
        )
      )
    )
  } else if (type === "customers") {
    const customers = await storeCustomers(req.scope, store.channel)
    csv = toCsv(
      ["email", "name", "phone", "country", "orders", "spent", "last_order"],
      customers.map((c) => [
        c.email, c.name, c.phone, c.country, c.orders,
        Object.entries(c.spent).map(([code, amount]) => `${amount} ${code.toUpperCase()}`).join(" | "),
        new Date(c.last).toISOString(),
      ])
    )
  } else {
    res.status(400).json({ error: "invalid" })
    return
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8")
  res.setHeader("Content-Disposition", `attachment; filename="${store.client.slug}-${type}.csv"`)
  res.send(csv)
}
