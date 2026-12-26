FROM node:22 AS builder

WORKDIR /app

# Copy package manifests first so npm ci is cached until dependencies change
COPY package.json package-lock.json ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/storefront/package.json ./apps/storefront/

ARG NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_LOCALES
# Fixed at build time: where the multi-store proxy forwards to, and the public
# API origin the browser is allowed to call (Content-Security-Policy).
ARG BACKEND_PROXY_URL=http://backend:9000
ENV BACKEND_PROXY_URL=$BACKEND_PROXY_URL
ARG PUBLIC_BACKEND_ORIGIN
ENV PUBLIC_BACKEND_ORIGIN=$PUBLIC_BACKEND_ORIGIN
ENV NEXT_PUBLIC_LOCALES=$NEXT_PUBLIC_LOCALES
ENV NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN npm install -g npm@11.21.3 \
    && npm config set fetch-retries 5 \
    && npm config set fetch-retry-factor 4 \
    && npm config set fetch-timeout 600000 \
    && npm ci

# Then copy the rest of the source; source-only changes reuse the cached layer above
COPY . .

ENV NODE_ENV=production
RUN npm run build -w @dtc/storefront

FROM node:22 AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/apps/storefront/.next/standalone/ .
COPY --from=builder /app/apps/storefront/.next/static ./apps/storefront/.next/static
COPY --from=builder /app/apps/storefront/public ./apps/storefront/public

EXPOSE 3000

CMD ["node", "apps/storefront/server.js"]
