import { taxFor, type TaxSettings } from "../utils/tax"
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "../utils/client-resolver"
import { backendUrl } from "../utils/invite"
import { payableOrder, resultUrl } from "../utils/order-pay"
import { claimOrderCustomer } from "../utils/buyer-accounts"
import { orderLanguage } from "../utils/order-language"

// The store owner must learn about a sale without watching the admin.
async function alertMerchant(container: SubscriberArgs["container"], orderId: string) {
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
    const { data } = await query.graph({
      entity: "order",
      fields: ["display_id", "total", "currency_code", "sales_channel_id"],
      filters: { id: orderId },
    })
    const sale = data[0]
    if (!sale?.sales_channel_id) return
    const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
    const [client] = (await service.listClients(
      { sales_channel_id: sale.sales_channel_id },
      {}
    )) as unknown as ClientRecord[]
    if (!client?.contact_email) return
    const notifications = container.resolve(Modules.NOTIFICATION) as any
    await notifications.createNotifications({
      to: client.contact_email,
      channel: "email",
      template: "merchant-order",
      data: {
        locale: client.config?.defaultLanguage,
        store: client.name,
        number: sale.display_id,
        total: Number(sale.total),
        currency: sale.currency_code,
        link: `${backendUrl()}/app/orders/${orderId}`,
      },
    })
  } catch (error) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[order-placed] merchant not notified: ${(error as Error).message}`)
  }
}

async function storeTax(container: SubscriberArgs["container"], orderId: string) {
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY) as any
    const { data } = await query.graph({
      entity: "order",
      fields: ["sales_channel_id", "shipping_address.country_code"],
      filters: { id: orderId },
    })
    const service = container.resolve<ClientModuleService>(CLIENT_MODULE)
    const [client] = (await service.listClients(
      { sales_channel_id: data[0]?.sales_channel_id },
      {}
    )) as unknown as ClientRecord[]
    if (!data[0]?.sales_channel_id) return undefined
    return taxFor(
      (client?.config ?? {}) as TaxSettings,
      data[0].shipping_address?.country_code
    )
  } catch {
    return undefined
  }
}

export default async function orderPlacedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const orderModule = container.resolve(Modules.ORDER) as {
    retrieveOrder: (
      id: string,
      config?: { relations?: string[] }
    ) => Promise<{
      id: string
      display_id?: number
      email?: string
      total?: number
      currency_code?: string
      items?: Array<{
        title?: string
        quantity?: number
        unit_price?: number
      }>
    }>
  }

  const order = await orderModule.retrieveOrder(data.id, {
    relations: ["items"],
  })

  await claimOrderCustomer(container, data.id).catch((error: Error) =>
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`[order-placed] buyer account not set: ${error.message}`)
  )
  await alertMerchant(container, data.id)
  const tax = await storeTax(container, data.id)

  if (!order?.email) {
    return
  }

  const notificationModule = container.resolve(Modules.NOTIFICATION) as {
    createNotifications: (input: {
      to: string
      channel: string
      template: string
      data: Record<string, unknown>
    }) => Promise<unknown>
  }

  const { locale, titles } = await orderLanguage(container, data.id)
  // A store's buyer can check, or finish, the payment from the email.
  const payable = await payableOrder(container, data.id).catch(() => null)

  await notificationModule.createNotifications({
    to: order.email,
    channel: "email",
    template: "order-placed",
    data: {
      order: {
        id: order.id,
        display_id: order.display_id,
        total: order.total,
        tax,
        locale,
        url: payable ? resultUrl(payable, locale ?? "en") : undefined,
        currency_code: order.currency_code,
        items: (order.items ?? []).map((i) => ({
          title:
            titles.get((i as { product_id?: string }).product_id ?? "") ?? i.title,
          quantity: i.quantity,
          unit_price: i.unit_price,
        })),
      },
    },
  })
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
