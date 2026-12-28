import Medusa from "@medusajs/js-sdk";
import { isMultiTenant, tenantKey } from "#tenant";

// Runtime config injected by the server layout (window.__PUBLIC_CONFIG__).
// Lets the browser bundle use the per-deployment env even though
// NEXT_PUBLIC_* values are inlined at build time.
declare global {
  interface Window {
    __PUBLIC_CONFIG__?: {
      medusaBackendUrl?: string;
      medusaPublishableKey?: string;
      stripePublishableKey?: string;
    };
  }
}

function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    const configured = window.__PUBLIC_CONFIG__?.medusaBackendUrl;
    if (configured?.startsWith("/")) return window.location.origin + configured;
    return (
      configured ??
      process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ??
      "http://localhost:9000"
    );
  }
  return (
    process.env.MEDUSA_BACKEND_URL ??
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ??
    "http://localhost:9000"
  );
}

function getPublishableKey(): string | undefined {
  if (typeof window !== "undefined") {
    return (
      window.__PUBLIC_CONFIG__?.medusaPublishableKey ??
      process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
    );
  }
  return process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY;
}

// Server + public catalog calls: no JWT storage (localStorage is browser-only).
export const medusaClient = new Medusa({
  baseUrl: getBaseUrl(),
  publishableKey: getPublishableKey(),
  debug: process.env.NODE_ENV === "development",
});

// Browser-only client for customer auth (login/register/account/orders):
// JWT in localStorage avoids cross-domain cookie issues (Vercel <-> backend).
export const medusaClientAuth = new Medusa({
  baseUrl: getBaseUrl(),
  publishableKey: getPublishableKey(),
  auth: {
    type: "jwt",
    jwtTokenStorageKey: "medusa_auth_token",
    jwtTokenStorageMethod: "local",
  },
});

// Server calls carry the key of the store being visited. The timeout keeps a
// misconfigured upstream from holding the streaming page open indefinitely.
const SERVER_FETCH_TIMEOUT = 10_000;
const serverFetch = medusaClient.client.fetch.bind(medusaClient.client);
const timedServerFetch: typeof medusaClient.client.fetch = (input, init) => {
  if (typeof window !== "undefined" || init?.signal) {
    return serverFetch(input, init);
  }
  return serverFetch(input, {
    ...init,
    signal: AbortSignal.timeout(SERVER_FETCH_TIMEOUT),
  });
};
medusaClient.client.fetch = (async (input, init) => {
  const headers = (init?.headers ?? {}) as Record<string, string>;
  if (
    typeof window !== "undefined" ||
    !isMultiTenant() ||
    headers["x-publishable-api-key"]
  ) {
    return timedServerFetch(input, init);
  }
  return timedServerFetch(input, {
    ...init,
    headers: { ...headers, "x-publishable-api-key": await tenantKey() },
  });
}) as typeof medusaClient.client.fetch;
