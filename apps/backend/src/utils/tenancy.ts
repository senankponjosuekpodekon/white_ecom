// One storefront serves every store when SHOPS_BASE_DOMAIN is set: each store
// is reached at <slug>.<base domain> or at its own domain.
export const RESERVED_SLUGS = ["www", "api", "admin", "app", "shop", "medusa", "mail"]

const baseDomain = () => process.env.SHOPS_BASE_DOMAIN?.toLowerCase().trim()

export function shopUrl(slug: string): string | null {
  const base = baseDomain()
  if (!base) return null
  const protocol = base.startsWith("localhost") ? "http" : "https"
  return `${protocol}://${slug}.${base}`
}

export const hostName = (host: string) =>
  host.toLowerCase().trim().replace(/:\d+$/, "").replace(/\.$/, "")

export function matchesHost(
  client: { slug: string; domains?: unknown },
  host: string
): boolean {
  const wanted = hostName(host)
  const base = baseDomain()
  if (base && wanted === `${client.slug}.${hostName(base)}`) return true
  const domains = Array.isArray(client.domains) ? (client.domains as string[]) : []
  return domains.some((domain) => hostName(domain) === wanted)
}

/** Vercel project that serves a store, for custom domains. */
export function storefrontProject(slug: string): string {
  if (baseDomain() && process.env.SHOPS_VERCEL_PROJECT) {
    return process.env.SHOPS_VERCEL_PROJECT
  }
  return `shop-${slug}`
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .slice(0, 52)
}

/** True when a hostname already routes to another shop, custom or generated. */
export function hostInUse(
  clients: Array<{ id?: string; slug: string; domains?: unknown; storefront_url?: string | null }>,
  host: string,
  exceptId?: string
): boolean {
  const wanted = hostName(host)
  return clients.some((client) => {
    if (client.id && client.id === exceptId) return false
    if (matchesHost(client, wanted)) return true
    try {
      return !!client.storefront_url && hostName(new URL(client.storefront_url).host) === wanted
    } catch {
      return false
    }
  })
}
