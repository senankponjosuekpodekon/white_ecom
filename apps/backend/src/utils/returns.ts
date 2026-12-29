import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { ClientRecord } from "./client-resolver"
import { backendUrl } from "./invite"
import { orderLanguage } from "./order-language"
import { patchOrderMetadata, refundOrder, shopUrl } from "./order-pay"
import { clientOfChannel } from "./shop-payments"
import { signThemeToken } from "./theme-token"

export type ReturnStatus = "requested" | "approved" | "refused" | "received" | "refunded"

export type ReturnRecord = {
  status: ReturnStatus
  items: { id: string; title: string; quantity: number }[]
  reason: string
  /** What the returned articles were paid, the refund proposed. */
  value: number
  requested_at: string
  updated_at: string
  note?: string
  refunded?: number
  received?: boolean
  restocked?: boolean
}

export type ReturnableOrder = {
  id: string
  displayId: number
  email: string
  customerId?: string
  channel: string
  status: string
  currency: string
  total: number
  items: { id: string; title: string; quantity: number; unit: number; variant_id?: string; fulfilled: number }[]
  metadata: Record<string, unknown>
  return?: ReturnRecord
}

export type ReturnError = "unknown" | "closed" | "items" | "state" | "amount" | "not-paid" | "manual-required"

export async function returnableOrder(
  container: MedusaContainer,
  orderId: string
): Promise<ReturnableOrder | null> {
  const orders = container.resolve(Modules.ORDER) as any
  const [order] = await orders.listOrders(
    { id: orderId },
    {
      select: ["id", "display_id", "email", "customer_id", "sales_channel_id", "status", "currency_code", "total", "metadata"],
      relations: [
        "items", "items.tax_lines", "items.adjustments",
        "shipping_methods", "shipping_methods.tax_lines", "shipping_methods.adjustments",
      ],
    }
  )
  if (!order) return null
  return {
    id: order.id,
    displayId: order.display_id,
    email: order.email,
    customerId: order.customer_id ?? undefined,
    channel: order.sales_channel_id,
    status: order.status,
    currency: order.currency_code,
    total: Number(order.total),
    items: (order.items ?? []).map((item: any) => ({
      id: item.id,
      title: item.product_title ?? item.title,
      quantity: Number(item.quantity),
      unit: Number(item.total) / Number(item.quantity || 1),
      variant_id: item.variant_id ?? undefined,
      fulfilled: Number(item.detail?.fulfilled_quantity ?? 0),
    })),
    metadata: order.metadata ?? {},
    return: Array.isArray(order.metadata?.return?.items) ? order.metadata.return : undefined,
  }
}

const lock = <T>(container: MedusaContainer, orderId: string, work: () => Promise<T>) =>
  (container.resolve(Modules.LOCKING) as any).execute(`order-return:${orderId}`, work, { timeout: 30 }) as Promise<T>

async function save(container: MedusaContainer, orderId: string, record: ReturnRecord) {
  await patchOrderMetadata(container, orderId, () => ({ return: record }))
}

async function mail(
  container: MedusaContainer,
  to: string,
  template: string,
  data: Record<string, unknown>
) {
  try {
    const notifications = container.resolve(Modules.NOTIFICATION) as any
    await notifications.createNotifications({ to, channel: "email", template, data })
  } catch (error) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[returns] ${template} not sent: ${(error as Error).message}`)
  }
}

export async function sendReturnLink(
  container: MedusaContainer,
  client: ClientRecord,
  order: { id: string; email: string; displayId: number },
  locale: string
) {
  const base = shopUrl(client) || process.env.STOREFRONT_URL || "http://localhost:8080"
  const token = signThemeToken({ kind: "return", owner: order.id }, 30 * 24 * 3600)
  await mail(container, order.email, "return-link", {
    locale,
    store: client.name,
    number: order.displayId,
    link: `${base}/${locale}/returns?token=${token}`,
  })
}

export async function requestReturn(
  container: MedusaContainer,
  orderId: string,
  items: { id: string; quantity: number }[],
  reason: string
): Promise<ReturnRecord | ReturnError> {
  return lock<ReturnRecord | ReturnError>(container, orderId, async () => {
    const order = await returnableOrder(container, orderId)
    if (!order) return "unknown"
    if (order.status === "canceled" || order.return) return "closed"
    const chosen = items.map((item) => ({ item: order.items.find((i) => i.id === item.id), quantity: item.quantity }))
    if (
      !chosen.length ||
      new Set(items.map((i) => i.id)).size !== items.length ||
      chosen.some(({ item, quantity }) => !item || !Number.isInteger(quantity) || quantity < 1 || quantity > item.quantity)
    ) {
      return "items"
    }
    const now = new Date().toISOString()
    const record: ReturnRecord = {
      status: "requested",
      items: chosen.map(({ item, quantity }) => ({ id: item!.id, title: item!.title, quantity })),
      reason,
      value: Math.round(chosen.reduce((sum, { item, quantity }) => sum + item!.unit * quantity, 0) * 100) / 100,
      requested_at: now,
      updated_at: now,
    }
    await save(container, orderId, record)
    const client = await clientOfChannel(container, order.channel)
    if (client?.contact_email) {
      await mail(container, client.contact_email, "return-requested", {
        locale: client.config?.defaultLanguage,
        store: client.name,
        number: order.displayId,
        reason,
        link: `${backendUrl()}/app/returns`,
      })
    }
    return record
  })
}

/** Puts shipped articles back on the shelf of the store. */
async function restock(container: MedusaContainer, order: ReturnableOrder, locationId: string) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
  const inventory = container.resolve(Modules.INVENTORY) as any
  let done = false
  for (const returned of order.return!.items) {
    const item = order.items.find((i) => i.id === returned.id)
    const quantity = Math.min(returned.quantity, item?.fulfilled ?? 0)
    if (!item?.variant_id || !quantity) continue
    const { data: links } = await query.graph({
      entity: "product_variant_inventory_item",
      fields: ["inventory_item_id", "required_quantity"],
      filters: { variant_id: item.variant_id },
    })
    for (const link of links) {
      const [level] = await inventory.listInventoryLevels({
        inventory_item_id: link.inventory_item_id,
        location_id: locationId,
      })
      if (!level) continue
      await inventory.adjustInventory(link.inventory_item_id, locationId, quantity * Number(link.required_quantity ?? 1))
      done = true
    }
  }
  return done
}

export type ReturnAction = "approve" | "refuse" | "receive" | "refund" | "refund-manual"

const FROM: Record<ReturnAction, ReturnStatus[]> = {
  approve: ["requested"],
  refuse: ["requested", "approved"],
  receive: ["approved", "refunded"],
  refund: ["approved", "received"],
  "refund-manual": ["approved", "received"],
}

export async function decideReturn(
  container: MedusaContainer,
  client: ClientRecord,
  orderId: string,
  action: ReturnAction,
  input: { note?: string; amount?: number }
): Promise<ReturnRecord | ReturnError> {
  return lock<ReturnRecord | ReturnError>(container, orderId, async () => {
    const order = await returnableOrder(container, orderId)
    if (!order?.return || order.channel !== client.sales_channel_id) return "unknown"
    if (!FROM[action].includes(order.return.status)) return "state"
    if ((action === "refund" || action === "refund-manual") && order.return.refunded) return "state"
    if (action === "receive" && (order.return.received || order.return.restocked)) return "state"
    const record: ReturnRecord = { ...order.return, updated_at: new Date().toISOString() }
    if (input.note) record.note = input.note
    let money: string | undefined
    if (action === "approve") record.status = "approved"
    else if (action === "refuse") record.status = "refused"
    else if (action === "receive") {
      record.received = true
      if (!record.refunded) record.status = "received"
      const location = (client.config as { stock_location_id?: string } | undefined)?.stock_location_id
      record.restocked = location ? await restock(container, order, location) : false
    } else {
      const amount = input.amount ?? record.value
      if (!(amount > 0) || amount > order.total) return "amount"
      const result = await refundOrder(container, orderId, action === "refund-manual", amount, `return-${orderId}`)
      if (result !== "done") return result
      record.status = "refunded"
      record.refunded = amount
      money = new Intl.NumberFormat(String(client.config?.defaultLanguage ?? "en"), {
        style: "currency",
        currency: order.currency.toUpperCase(),
      }).format(amount)
    }
    await save(container, orderId, record)
    const { locale } = await orderLanguage(container, orderId)
    await mail(container, order.email, "return-update", {
      locale,
      store: client.name,
      number: order.displayId,
      status: action === "receive" ? "received" : record.status,
      note: input.note,
      amount: money,
    })
    return record
  })
}
