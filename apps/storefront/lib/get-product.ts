import { unstable_cache } from "next/cache";
import { tenantKey } from "#tenant";
import { medusaClient } from "./medusa-client";
import { normalizeProductPrices } from "./get-products";
import { getStoreConfig } from "./get-store-config";
import { getRegionId } from "./regions";
import { localizeProduct } from "./localize";
import type { Product } from "./types";

const fields = [
  "id",
  "title",
  "description",
  "handle",
  "thumbnail",
  "status",
  "metadata",
  "variants.id",
  "variants.title",
  "variants.sku",
  "variants.inventory_quantity",
  "variants.calculated_price.*",
].join(",");

const fetchProduct = unstable_cache(
  async (
    handle: string,
    key: string,
    regionId?: string,
    locale?: string
  ): Promise<Product | null> => {
    const params = new URLSearchParams({ handle, limit: "1", fields });
    if (locale) params.set("locale", locale);
    if (regionId) params.set("region_id", regionId);
    const { products } = await medusaClient.client.fetch<{
      products: Product[];
    }>(`/store/products?${params.toString()}`, {
      method: "GET",
      headers: { "x-publishable-api-key": key },
    });
    const product = products?.[0];
    return product
      ? localizeProduct(normalizeProductPrices(product), locale)
      : null;
  },
  ["product"],
  { revalidate: 60, tags: ["product"] }
);

export const getProduct = async (
  handle: string,
  locale?: string
): Promise<Product | null> => {
  try {
    // Route params arrive percent-encoded: "karité" would never match.
    const regionId = await getRegionId(await getStoreConfig());
    return await fetchProduct(
      decodeURIComponent(handle),
      await tenantKey(),
      regionId,
      locale
    );
  } catch (err) {
    console.error(`[getProduct] Failed to load product ${handle}:`, err);
    return null;
  }
};
