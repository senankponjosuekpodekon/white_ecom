// A sale agreed outside the shop (phone, chat, counter), recorded by the
// merchant. It goes through the same cart as an online order, so stock, taxes,
// numbering and e-mails behave the same.
import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import {
  addShippingMethodToCartWorkflow,
  completeCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  listShippingOptionsForCartWorkflow,
} from "@medusajs/medusa/core-flows"
import type { ClientRecord } from "./client-resolver"
import { channelProductIds } from "./channel-products"
import { ensureRegion } from "./market"
import { markOrderPaid, payableOrder, saveOrderPayment } from "./order-pay"

export type ManualOrder = {
  items: { variant_id: string; quantity: number; unit_price?: number }[]
  email?: string
  first_name: string
  last_name?: string
  phone?: string
  address_1: string
  city: string
  postal_code?: string
  country_code: string
  currency: string
  payment: "cod" | "transfer" | "paid"
  /** Stable identifier of one form submission, so a retry resumes the same sale. */
  operation_id?: string
}

async function existingOrder(container: MedusaContainer, channel: string, operation: string) {
  const orders = container.resolve(Modules.ORDER) as any
  const [order] = await orders.listOrders(
    { sales_channel_id: channel, metadata: { manual_operation: operation } },
    { select: ["id"], take: 1 }
  )
  return order?.id as string | undefined
}

export async function createManualOrder(
  container: MedusaContainer,
  client: ClientRecord,
  input: ManualOrder
): Promise<{ id: string; display_id?: number }> {
  const channel = client.sales_channel_id!
  const config = (client.config ?? {}) as Record<string, any>

  const products = container.resolve(Modules.PRODUCT) as any
  const variants = await products.listProductVariants(
    { id: input.items.map((i) => i.variant_id) },
    { select: ["id", "product_id"], take: null }
  )
  const own = new Set(
    await channelProductIds(container, [channel], variants.map((v: any) => v.product_id))
  )
  if (
    input.items.some(
      (item) => !own.has(variants.find((v: any) => v.id === item.variant_id)?.product_id)
    )
  ) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Product outside your store")
  }

  const createOrder = async () => {
    const region = await ensureRegion(container, input.currency)
    const address = {
      first_name: input.first_name,
      last_name: input.last_name ?? "",
      phone: input.phone ?? "",
      address_1: input.address_1,
      city: input.city,
      postal_code: input.postal_code ?? "",
      country_code: input.country_code.toLowerCase(),
    }
    const { result: cart } = await createCartWorkflow(container).run({
      input: {
        region_id: region,
        sales_channel_id: channel,
        currency_code: input.currency,
        ...(input.email ? { email: input.email } : {}),
        shipping_address: address,
        items: input.items.map((item) => ({
          variant_id: item.variant_id,
          quantity: item.quantity,
          ...(item.unit_price !== undefined ? { unit_price: item.unit_price } : {}),
        })),
        metadata: {
          source: "manual",
          locale: config.defaultLanguage ?? "en",
          ...(input.operation_id ? { manual_operation: input.operation_id } : {}),
        },
      } as any,
    })

    const { result: options } = await listShippingOptionsForCartWorkflow(container).run({
      input: { cart_id: cart.id },
    })
    const mine = [config.shipping_option_id, config.international_option_id].filter(Boolean)
    const option = (options as any[]).find((o) => mine.includes(o.id))
    if (!option) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No delivery to this country")
    }
    await addShippingMethodToCartWorkflow(container).run({
      input: { cart_id: cart.id, options: [{ id: option.id }] },
    })
    const { result: collection } = await createPaymentCollectionForCartWorkflow(container).run({
      input: { cart_id: cart.id },
    })
    await createPaymentSessionsWorkflow(container).run({
      input: { payment_collection_id: collection.id, provider_id: "pp_system_default" },
    })
    const { result } = await completeCartWorkflow(container).run({ input: { id: cart.id } })
    return result.id as string
  }

  const recordPayment = async (orderId: string) => {
    const order = await payableOrder(container, orderId)
    if (order) {
      const method = input.payment === "transfer" ? "transfer" : "cod"
      await saveOrderPayment(container, order, { method })
      if (input.payment === "paid") await markOrderPaid(container, order.id, method)
    }
    const saved = await payableOrder(container, orderId)
    return { id: orderId, display_id: saved?.displayId }
  }

  const createAndRecord = async () => recordPayment(await createOrder())
  if (!input.operation_id) return createAndRecord()

  const locking = container.resolve(Modules.LOCKING) as any
  return locking.execute(
    `manual-order:${client.id}:${input.operation_id}`,
    async () => recordPayment((await existingOrder(container, channel, input.operation_id!)) ?? (await createOrder())),
    { timeout: 30 }
  )
}
