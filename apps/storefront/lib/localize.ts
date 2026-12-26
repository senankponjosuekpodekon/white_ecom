import type { Product } from "./types";

/** Title and description in the visitor's language, when the merchant confirmed them. */
export function localizeProduct(product: Product, locale?: string): Product {
  const texts = (
    product.metadata?.i18n as
      | Record<string, { title?: string; description?: string }>
      | undefined
  )?.[locale ?? ""];
  if (!texts?.title) return product;
  return {
    ...product,
    title: texts.title,
    description: texts.description || product.description,
  };
}
