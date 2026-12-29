import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { medusaClient } from "./medusa-client";
import { getStoreConfig } from "./get-store-config";
import { getLocale } from "next-intl/server";
import { getRegionId } from "./regions";
import { visitorCurrency } from "./currency";
import type { Cart, CartAddress } from "./types";

export const CART_COOKIE = "cartId";

async function getCartCookie() {
  return (await cookies()).get(CART_COOKIE)?.value;
}

export async function getCart(): Promise<Cart | null> {
  const cartId = await getCartCookie();
  if (!cartId) {
    return null;
  }

  try {
    const fields = [
      "total",
      "subtotal",
      "discount_total",
      "promotions.id",
      "promotions.code",
      "currency_code",
      "email",
      "shipping_address.*",
      "billing_address.*",
      "shipping_methods.*",
      "items.*",
      "items.variant_id",
      "items.product_title",
      "items.subtitle",
      "items.product.title",
      "items.product.thumbnail",
      "shipping_address.*",
      "billing_address.*",
    ].join(",")
    const { cart } = await medusaClient.client.fetch<{ cart: Cart }>(
      `/store/carts/${cartId}?fields=${fields}`,
      { method: "GET" }
    );
    // Medusa v2 cart line items don't expose a nested variant object;
    // callers expect item.variant.{id,title,sku}.
    for (const item of cart?.items ?? []) {
      if (!item.variant) {
        item.variant = {
          id: item.variant_id ?? item.id,
          title: item.subtitle ?? item.product_title ?? item.title,
        };
      }
    }
    return cart ?? null;
  } catch {
    return null;
  }
}

export async function createCart(): Promise<Cart> {
  const config = await getStoreConfig();
  const regionId = await getRegionId(config);
  const { cart } = await medusaClient.client.fetch<{ cart: Cart }>(
    "/store/carts",
    {
      method: "POST",
      body: {
        currency_code: await visitorCurrency(config),
        ...(regionId ? { region_id: regionId } : {}),
        // The order emails are written in this language.
        metadata: { locale: await getLocale() },
      },
    }
  );

  const cookieStore = await cookies()
  const isProduction = process.env.NODE_ENV === "production"
  cookieStore.set(CART_COOKIE, cart.id, {
    httpOnly: true,
    secure: isProduction || process.env.COOKIE_SECURE === "true",
    // Off-site payment providers return through a top-level navigation: Strict
    // would omit this cart correlation cookie. Lax still blocks embedded CSRF.
    sameSite: "lax",
    path: "/",
  });

  return cart;
}

export async function addToCart(
  variantId: string,
  quantity: number
): Promise<Cart> {
  let cart = await getCart();
  if (!cart) {
    cart = await createCart();
  }

  const { cart: updated } = await medusaClient.client.fetch<{
    cart: Cart;
  }>(`/store/carts/${cart.id}/line-items`, {
    method: "POST",
    body: { variant_id: variantId, quantity },
  });

  revalidatePath("/");
  revalidatePath("/cart");

  return updated;
}

export async function removeFromCart(lineItemId: string): Promise<Cart | null> {
  const cart = await getCart();
  if (!cart) return null;

  const { cart: updated } = await medusaClient.client.fetch<{
    cart: Cart;
  }>(`/store/carts/${cart.id}/line-items/${lineItemId}`, {
    method: "DELETE",
  });

  revalidatePath("/");
  revalidatePath("/cart");

  return updated ?? null;
}

export async function updateLineItem(
  lineItemId: string,
  quantity: number
): Promise<Cart | null> {
  const cart = await getCart();
  if (!cart) return null;

  const { cart: updated } = await medusaClient.client.fetch<{
    cart: Cart;
  }>(`/store/carts/${cart.id}/line-items/${lineItemId}`, {
    method: "POST",
    body: { quantity },
  });

  revalidatePath("/");
  revalidatePath("/cart");

  return updated ?? null;
}

export async function applyPromoCode(
  cartId: string,
  code: string
): Promise<boolean> {
  try {
    await medusaClient.client.fetch(`/store/carts/${cartId}/promotions`, {
      method: "POST",
      body: { promo_codes: [code] },
    });
    revalidatePath("/checkout");
    revalidatePath("/cart");
    return true;
  } catch {
    return false;
  }
}

export async function removePromoCode(
  cartId: string,
  code: string
): Promise<boolean> {
  try {
    await medusaClient.client.fetch(`/store/carts/${cartId}/promotions`, {
      method: "DELETE",
      body: { promo_codes: [code] },
    });
    revalidatePath("/checkout");
    revalidatePath("/cart");
    return true;
  } catch {
    return false;
  }
}

export async function updateCartDetails(
  cartId: string,
  data: {
    email: string;
    shipping_address: CartAddress;
    billing_address: CartAddress;
  }
): Promise<boolean> {
  try {
    await medusaClient.client.fetch(`/store/carts/${cartId}`, {
      method: "POST",
      body: { ...data, metadata: { locale: await getLocale() } },
    });
    return true;
  } catch {
    // Stores shipping worldwide take addresses outside the cart's region.
    try {
      await medusaClient.client.fetch(`/store/carts/${cartId}/abroad-address`, {
        method: "POST",
        body: {
          email: data.email,
          shipping_address: data.shipping_address,
        },
      });
      return true;
    } catch {
      return false;
    }
  }
}
