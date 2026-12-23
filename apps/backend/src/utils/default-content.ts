import { deepMerge } from "./merge";

export type ProductPageBlock = {
  type: string
  enabled?: boolean
  options?: Record<string, unknown>
}

export type HomePageSection = {
  type: string
  enabled?: boolean
  options?: Record<string, unknown>
}

export type MinimogSection = {
  id: string
  type: string
  enabled?: boolean
  design?: string
  settings?: Record<string, unknown>
  blocks?: Record<string, Record<string, unknown>>
  block_order?: string[]
}


export type CustomPageSection = {
  type: "hero" | "text" | "image" | "cta" | "products";
  title?: string;
  subtitle?: string;
  text?: string;
  image?: string;
  ctaLabel?: string;
  ctaHref?: string;
  categoryHandle?: string;
  limit?: number;
}

export type CustomPage = {
  title?: string;
  sections?: CustomPageSection[];
}

export type LocalizedContent = {
  minimog?: {
    sections?: MinimogSection[]
    sectionOrder?: string[]
  }
  homePage?: {
    sections?: HomePageSection[]
  }
  productPage?: {
    layout?: string
    blocks?: ProductPageBlock[]
  }
  site?: {
    description?: string;
    keywords?: string;
    titleTemplate?: string;
  };
  hero?: {
    title?: string;
    subtitle?: string;
    cta?: string;
    image?: string;
  };
  features?: Array<{ title?: string; text?: string }>;
  valueProposition?: {
    title?: string;
    text?: string;
  };
  socialProof?: {
    title?: string;
    stats?: Array<{ label: string; value: string }>;
  };
  cta?: {
    title?: string;
    subtitle?: string;
    button?: string;
  };
  policies?: {
    shipping?: string;
    returns?: string;
    privacy?: string;
    legal?: string;
  };
  contact?: {
    title?: string;
    intro?: string;
    email?: string;
    phone?: string;
    address?: string;
    hours?: string;
    social?: Array<{ name: string; url: string }>;
  };
  legal?: {
    mentions?: string;
    terms?: string;
  };
  footer?: {
    text?: string;
    links?: Array<{ label: string; href: string }>;
  };
  merchant?: {
    brand?: string;
    googleProductCategory?: string;
    shipping?: string;
    identifierExists?: "yes" | "no";
  };
  ads?: {
    gtagId?: string;
    pixelId?: string;
  };
  pages?: Record<string, CustomPage>;
};

export type ClientContent = {
  fr?: Partial<LocalizedContent>;
  en?: Partial<LocalizedContent>;
};

const defaultLocalizedContent: LocalizedContent = {
  // Neutral starting point: no market, product or claim specific to a store.
  minimog: {
    sections: [
      { id: "home-hero", type: "slider", enabled: true, settings: {}, blocks: { "slide-0": { type: "slider_item", settings: { title: "Bienvenue", button_text: "Voir le catalogue", button_link: "/fr/products", text_color: "white" } } }, block_order: ["slide-0"] },
      { id: "home-products", type: "featured-collection", enabled: true, settings: {} },
    ],
    sectionOrder: ["home-hero", "home-products"],
  },

  homePage: {
    sections: [
      {
        type: "hero",
        enabled: true,
        options: {
          slides: [
            { title: "Bienvenue", subtitle: "Découvrez notre sélection.", cta: "Voir le catalogue", ctaHref: "/products", image: "" },
          ],
        },
      },
      { type: "featured_products", enabled: true, options: { heading: "Nos produits", limit: 8 } },
      { type: "social_proof", enabled: true },
    ],
  },
  productPage: {
    layout: "split",
    blocks: [
      { type: "breadcrumb", enabled: true },
      { type: "gallery", enabled: true },
      { type: "title", enabled: true },
      { type: "price", enabled: true },
      { type: "tabs", enabled: true },
      {
        type: "buy_buttons",
        enabled: true,
        options: { show_quantity: true, show_buy_now: true },
      },
      { type: "meta", enabled: false, options: { show_sku: true, show_vendor: true } },
      { type: "badges", enabled: false },
      { type: "shipping_info", enabled: false },
      { type: "trust_badge", enabled: false },
      { type: "inventory_status", enabled: false },
      { type: "share", enabled: true },
      { type: "recommendations", enabled: true },
      { type: "sticky_atc", enabled: true },
    ],
  },
  site: {
    description: "Boutique en ligne moderne et fiable. Découvrez notre catalogue.",
    keywords: "boutique, e-commerce, produits",
    titleTemplate: "%s",
  },
  hero: { title: "Bienvenue", subtitle: "Découvrez notre sélection.", cta: "Voir le catalogue", image: "" },
  features: [],
  valueProposition: {},
  socialProof: {},
  cta: {
    title: "Prêt à commander ?",
    subtitle: "Parcourez notre catalogue et profitez dès maintenant de nos offres.",
    button: "Voir les produits",
  },
  policies: {},
  contact: {},
  legal: {
    mentions: "Mentions légales à compléter (éditeur, hébergeur, SIRET, etc.).",
    terms: "Conditions de service à compléter (CGV, responsabilités, paiement, livraison, rétractation).",
  },
  footer: {
    text: "Tous droits réservés.",
    links: [
      { label: "Livraison", href: "/shipping" },
      { label: "Retours", href: "/returns" },
      { label: "Confidentialité", href: "/privacy" },
      { label: "Contact", href: "/contact" },
      { label: "Mentions légales", href: "/legal" },
      { label: "CGV", href: "/terms" },
    ],
  },
  merchant: {
    brand: "",
    googleProductCategory: "",
    shipping: "",
    identifierExists: "no",
  },
  ads: {
    gtagId: "",
    pixelId: "",
  },
};

const defaultEnglishContent: LocalizedContent = {
  homePage: {
    sections: [
      {
        type: "hero",
        enabled: true,
        options: {
          slides: [
            { title: "Welcome", subtitle: "Discover our selection.", cta: "See the catalogue", ctaHref: "/products", image: "" },
          ],
        },
      },
      { type: "featured_products", enabled: true, options: { heading: "Our products", limit: 8 } },
      { type: "social_proof", enabled: true },
    ],
  },
  productPage: {
    layout: "split",
    blocks: [
      { type: "breadcrumb", enabled: true },
      { type: "gallery", enabled: true },
      { type: "title", enabled: true },
      { type: "price", enabled: true },
      { type: "tabs", enabled: true },
      {
        type: "buy_buttons",
        enabled: true,
        options: { show_quantity: true, show_buy_now: true },
      },
      { type: "meta", enabled: false, options: { show_sku: true, show_vendor: true } },
      { type: "badges", enabled: false },
      { type: "shipping_info", enabled: false },
      { type: "trust_badge", enabled: false },
      { type: "inventory_status", enabled: false },
      { type: "share", enabled: true },
      { type: "recommendations", enabled: true },
      { type: "sticky_atc", enabled: true },
    ],
  },
  site: {
    description: "Modern and reliable online store. Discover our catalogue.",
    keywords: "shop, e-commerce, products",
    titleTemplate: "%s",
  },
  hero: { title: "Welcome", subtitle: "Discover our selection.", cta: "See the catalogue", image: "" },
  features: [],
  valueProposition: {},
  socialProof: {},
  cta: {
    title: "Ready to order?",
    subtitle: "Browse our catalogue and take advantage of our offers today.",
    button: "See products",
  },
  policies: {},
  contact: {},
  legal: {
    mentions: "Legal mentions to be completed (publisher, host, registration number, etc.).",
    terms: "Terms of service to be completed (sales, liability, payment, delivery, withdrawal).",
  },
  footer: {
    text: "All rights reserved.",
    links: [
      { label: "Shipping", href: "/shipping" },
      { label: "Returns", href: "/returns" },
      { label: "Privacy", href: "/privacy" },
      { label: "Contact", href: "/contact" },
      { label: "Legal mentions", href: "/legal" },
      { label: "Terms", href: "/terms" },
    ],
  },
  merchant: {
    brand: "",
    googleProductCategory: "",
    shipping: "",
    identifierExists: "no",
  },
  ads: {
    gtagId: "",
    pixelId: "",
  },
};

export const defaultContent: ClientContent = {
  fr: defaultLocalizedContent,
  en: defaultEnglishContent,
};

export function mergeContent(
  base: ClientContent,
  override?: ClientContent
): ClientContent {
  if (!override) return base;
  const from = base as Record<string, unknown>;
  const over = override as Record<string, unknown>;
  const locales = new Set([...Object.keys(from), ...Object.keys(over)]);
  return Object.fromEntries(
    [...locales].map((locale) => [
      locale,
      deepMerge(
        (from[locale] ?? {}) as Record<string, unknown>,
        (over[locale] ?? {}) as Record<string, unknown>
      ),
    ])
  ) as ClientContent;
}
