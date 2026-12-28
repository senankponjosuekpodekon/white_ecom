import type { MetadataRoute } from "next";
import { getStoreConfig } from "@/lib/get-store-config";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // Each store advertises its own sitemap.
  const base = (await getStoreConfig()).siteUrl.replace(/\/$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/*/cart", "/*/checkout", "/*/checkout/result", "/cart", "/checkout"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
