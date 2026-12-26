import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { openRegion } from "../utils/market"

// Since Medusa 2.24 an order is refused when its country is not listed in the
// region. Regions here only carry a currency, so their lists are emptied.
export default async function openRegions({ container }: { container: MedusaContainer }) {
  const regions = await (container.resolve(Modules.REGION) as any).listRegions(
    {},
    { relations: ["countries"], take: 200 }
  )
  for (const region of regions) {
    if (region.countries?.length) await openRegion(container, region.id)
  }
}
