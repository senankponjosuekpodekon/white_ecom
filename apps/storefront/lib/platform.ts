// Platform-only pages (/sell, /offre) are marketing/onboarding pages for the
// storefront operator. Tenant storefronts (shop-<slug> deployments) must not
// expose them: they are hidden unless NEXT_PUBLIC_IS_PLATFORM=1 is set.
export const isPlatformStorefront =
  process.env.NEXT_PUBLIC_IS_PLATFORM === "1";
