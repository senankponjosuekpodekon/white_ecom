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
