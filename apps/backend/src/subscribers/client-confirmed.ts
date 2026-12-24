import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { deliverStore } from "../utils/deliver-store"

export default async function clientConfirmedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  await deliverStore(container, data.id)
}

export const config: SubscriberConfig = { event: "client.confirmed" }
