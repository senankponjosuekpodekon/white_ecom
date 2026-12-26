import { cache } from "react";
import { medusaClient } from "./medusa-client";

export type ProductCategory = {
  id: string;
  name: string;
  handle: string;
  parent_category_id: string | null;
};

// Categories are shared by the whole platform: a store only shows those (and
// their parents) that contain one of its own products.
function withProducts(
  categories: ProductCategory[],
  products: Array<{ categories?: Array<{ id: string }> | null }>
) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const used = new Set<string>();
  for (const product of products) {
    for (const category of product.categories ?? []) {
      let current = byId.get(category.id);
      while (current && !used.has(current.id)) {
        used.add(current.id);
        current = byId.get(current.parent_category_id ?? "");
      }
    }
  }
  return categories.filter((c) => used.has(c.id));
}

export const getCategories = cache(
  async (locale?: string): Promise<ProductCategory[]> => {
    try {
      const params = new URLSearchParams({
        fields: "id,name,handle,parent_category_id",
        include_descendants_tree: "false",
      });
      if (locale) params.set("locale", locale);
      const [{ product_categories }, { products }] = await Promise.all([
        medusaClient.client.fetch<{ product_categories: ProductCategory[] }>(
          `/store/product-categories?${params.toString()}&limit=1000`,
          { method: "GET" }
        ),
        medusaClient.client.fetch<{
          products: Array<{ categories?: Array<{ id: string }> | null }>;
        }>("/store/products?fields=id,categories.id&limit=1000", {
          method: "GET",
        }),
      ]);
      return withProducts(product_categories ?? [], products ?? []);
    } catch {
      return [];
    }
  }
);
