import type { MedusaContainer } from "@medusajs/framework/types"
import { runBilling } from "../utils/billing"

export default async function billing(container: MedusaContainer) {
  await runBilling(container)
}

export const config = { name: "subscription-billing", schedule: "17 * * * *" }
