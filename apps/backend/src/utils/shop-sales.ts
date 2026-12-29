// Scheduled sales and customer groups of one store, on top of Medusa price
// lists. A list or group names its store; merchants never reach the Medusa
// endpoints, which show every store at once.
import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import {
  createCustomerGroupsWorkflow,
  createPriceListsWorkflow,
  deleteCustomerGroupsWorkflow,
  deletePriceListsWorkflow,
  linkCustomersToCustomerGroupWorkflow,
} from "@medusajs/medusa/core-flows"
import type { ClientRecord } from "./client-resolver"
import { shopAccountOf, shopOfCustomer } from "./buyer-accounts"
import { storeCatalog } from "./store-catalog"

const owner = (clientId: string) => `shop:${clientId}`
const GROUP_RULE = "customer.groups.id"

export type Sale = {
  id: string
  title: string
  percent: number
  starts_at: string | null
  ends_at: string | null
  group_id: string | null
  products: number
}

export type Group = { id: string; name: string; members: { id: string; email: string }[] }

async function storeLists(container: MedusaContainer, clientId: string) {
  const pricing = container.resolve(Modules.PRICING) as any
  const lists = await pricing.listPriceLists(
    {},
    { relations: ["price_list_rules"], take: null }
  )
  return (lists as any[]).filter((l) => String(l.description).startsWith(`${owner(clientId)}|`))
}

export async function listSales(container: MedusaContainer, clientId: string): Promise<Sale[]> {
  return (await storeLists(container, clientId)).map((list) => {
    // "shop:<id>|<percent>|<number of products>"
    const [, percent, products] = String(list.description).split("|")
    const rule = (list.price_list_rules ?? []).find((r: any) => r.attribute === GROUP_RULE)
    return {
      id: list.id,
      title: list.title,
      percent: Number(percent),
      starts_at: list.starts_at ?? null,
      ends_at: list.ends_at ?? null,
      group_id: rule ? [rule.value].flat()[0] : null,
      products: Number(products),
    }
  })
}

export async function createSale(
  container: MedusaContainer,
  client: ClientRecord,
  input: {
    title: string
    percent: number
    product_ids: string[]
    starts_at?: string
    ends_at?: string
    group_id?: string
  }
) {
  const catalog = await storeCatalog(container, client.sales_channel_id!)
  const wanted = new Set(input.product_ids)
  // A product sold by several stores has one price: no single store may cut it.
  const chosen = catalog.filter((p) => !p.shared && (!wanted.size || wanted.has(p.id)))
  if (!chosen.length || [...wanted].some((id) => !chosen.some((p) => p.id === id))) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "products")
  }
  if (input.group_id && !(await listGroups(container, client.id)).some((g) => g.id === input.group_id)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "group")
  }
  const round = (amount: number, currency: string) => {
    const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits!
    return Number(amount.toFixed(digits))
  }
  const prices = chosen.flatMap((product) =>
    product.variants.flatMap((variant) =>
      variant.prices.map((price) => ({
        variant_id: variant.id,
        currency_code: price.currency_code,
        amount: round(price.amount * (1 - input.percent / 100), price.currency_code),
        ...(price.min_quantity ? { min_quantity: price.min_quantity } : {}),
      }))
    )
  )
  if (!prices.length) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "products")
  }
  await createPriceListsWorkflow(container).run({
    input: {
      price_lists_data: [
        {
          title: input.title,
          description: `${owner(client.id)}|${input.percent}|${chosen.length}`,
          type: "sale",
          status: "active",
          starts_at: input.starts_at,
          ends_at: input.ends_at,
          rules: input.group_id ? { [GROUP_RULE]: [input.group_id] } : {},
          prices,
        },
      ],
    } as any,
  })
}

export async function deleteSale(container: MedusaContainer, clientId: string, id: string) {
  if (!(await storeLists(container, clientId)).some((l) => l.id === id)) return false
  await deletePriceListsWorkflow(container).run({ input: { ids: [id] } })
  return true
}

export async function listGroups(container: MedusaContainer, clientId: string): Promise<Group[]> {
  const customers = container.resolve(Modules.CUSTOMER) as any
  const groups = await customers.listCustomerGroups({}, { relations: ["customers"], take: null })
  return (groups as any[])
    .filter((g) => g.metadata?.shop_id === clientId)
    .map((g) => ({
      id: g.id,
      name: g.metadata.label ?? g.name,
      members: (g.customers ?? []).map((c: any) => ({ id: c.id, email: c.email })),
    }))
}

export async function createGroup(container: MedusaContainer, client: ClientRecord, label: string) {
  if ((await listGroups(container, client.id)).some((g) => g.name === label)) {
    throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "taken")
  }
  await createCustomerGroupsWorkflow(container).run({
    input: {
      // Group names are unique across the platform.
      customersData: [{ name: `${client.slug}: ${label}`, metadata: { shop_id: client.id, label } }],
    },
  })
}

export async function deleteGroup(container: MedusaContainer, clientId: string, id: string) {
  if (!(await listGroups(container, clientId)).some((g) => g.id === id)) return false
  const sales = (await listSales(container, clientId)).filter((s) => s.group_id === id)
  if (sales.length) {
    await deletePriceListsWorkflow(container).run({ input: { ids: sales.map((s) => s.id) } })
  }
  await deleteCustomerGroupsWorkflow(container).run({ input: { ids: [id] } })
  return true
}

/** Adds or removes a buyer who has an account in this store. */
export async function setMember(
  container: MedusaContainer,
  clientId: string,
  groupId: string,
  buyer: { email?: string; customerId?: string },
  member: boolean
): Promise<"done" | "unknown" | "no-account"> {
  const group = (await listGroups(container, clientId)).find((g) => g.id === groupId)
  if (!group) return "unknown"
  let id = buyer.customerId
  if (member) {
    const account = await shopAccountOf(container, buyer.email!, clientId)
    // A shared account from before stores were separated is not this store's.
    if (!account || shopOfCustomer(account) !== clientId) return "no-account"
    id = account.id
  } else if (!group.members.some((m) => m.id === id)) {
    return "unknown"
  }
  await linkCustomersToCustomerGroupWorkflow(container).run({
    input: { id: groupId, ...(member ? { add: [id!] } : { remove: [id!] }) },
  })
  return "done"
}
