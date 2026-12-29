"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { attachCartToBuyer } from "@/lib/actions/buyer-cart"

// On the basket and checkout pages, a signed-in buyer's basket becomes theirs.
export function BuyerCart() {
  const pathname = usePathname()

  useEffect(() => {
    if (!/\/(cart|checkout)\/?$/.test(pathname)) return
    let token: string | null = null
    try {
      token = localStorage.getItem("medusa_auth_token")
    } catch {
      // Storage can be unavailable in private windows.
    }
    if (token) void attachCartToBuyer(token)
  }, [pathname])

  return null
}
