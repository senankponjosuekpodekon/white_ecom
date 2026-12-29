"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { medusaClient } from "../medusa-client"
import { CART_COOKIE } from "../cart"

// The basket is kept on the server and the buyer's session in the browser:
// this ties the two, so that the buyer's own prices apply.
export async function attachCartToBuyer(token: string): Promise<void> {
  const cartId = (await cookies()).get(CART_COOKIE)?.value
  if (!cartId || !token) return
  try {
    await medusaClient.client.fetch(`/store/carts/${cartId}/customer`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    })
    revalidatePath("/")
  } catch {
    // An expired session or a finished basket changes nothing.
  }
}

// Logging out starts the next visitor with a new basket: a basket tied to the
// former buyer must never be reused as a guest basket on a shared computer.
export async function releaseCartOnLogout(): Promise<void> {
  (await cookies()).delete(CART_COOKIE)
  revalidatePath("/")
  revalidatePath("/cart")
}
