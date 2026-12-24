// Which store is being visited. With MULTI_TENANT=1 one deployment serves every
// store and the host name decides; otherwise the environment does.
// Server only: the browser build resolves this module to tenant.browser.ts.
import { cache } from "react";
import { headers } from "next/headers";

export type Tenant = { publishableKey: string; isPlatform: boolean };

const envKey = () => process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "";

export const isMultiTenant = () => process.env.MULTI_TENANT === "1";

const hostName = (host: string) => host.toLowerCase().replace(/:\d+$/, "");

/** null when no store answers on the requested host. */
export const getTenant = cache(async (): Promise<Tenant | null> => {
  if (!isMultiTenant()) {
    return {
      publishableKey: envKey(),
      isPlatform: process.env.NEXT_PUBLIC_IS_PLATFORM === "1",
    };
  }
  const host = hostName((await headers()).get("host") ?? "");
  const platformHosts = (process.env.PLATFORM_HOST ?? "")
    .split(",")
    .map((h) => hostName(h.trim()))
    .filter(Boolean);
  if (platformHosts.includes(host)) {
    return { publishableKey: envKey(), isPlatform: true };
  }
  const backend =
    process.env.MEDUSA_BACKEND_URL ??
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ??
    "http://localhost:9000";
  const res = await fetch(`${backend}/shop?host=${encodeURIComponent(host)}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) return null;
  const { publishableKey } = (await res.json()) as { publishableKey: string };
  return { publishableKey, isPlatform: false };
});

// An unknown host must never fall back to another store's key.
export async function tenantKey(): Promise<string> {
  return (await getTenant())?.publishableKey || "unknown-store";
}
