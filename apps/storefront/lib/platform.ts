// Platform-only pages (/sell, /offre) are marketing/onboarding pages for the
// operator. Stores must not expose them.
import { getTenant } from "#tenant";

export async function isPlatformStorefront(): Promise<boolean> {
  return (await getTenant())?.isPlatform === true;
}
