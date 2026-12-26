"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { medusaClient } from "../medusa-client";
import { getStoreConfig } from "../get-store-config";
import { getRegionId } from "../regions";
import { CURRENCY_COOKIE } from "../currency";

export async function setCurrencyAction(formData: FormData) {
  const config = await getStoreConfig();
  const currency = String(formData.get("currency") ?? "");
  if (!config.currencies.includes(currency)) return;

  const store = await cookies();
  // Migrate the current cart before committing the preference: a cart that
  // cannot be repriced must stay available in its original currency.
  const cartId = store.get("cartId")?.value;
  if (cartId) {
    try {
      const regionId = await getRegionId(config, currency);
      if (!regionId) throw new Error("No region for currency");
      await medusaClient.client.fetch(`/store/carts/${cartId}`, {
        method: "POST",
        body: { region_id: regionId },
      });
    } catch {
      return;
    }
  }
  store.set(CURRENCY_COOKIE, currency, { path: "/", sameSite: "lax", maxAge: 31536000 });
  revalidatePath("/", "layout");
}
