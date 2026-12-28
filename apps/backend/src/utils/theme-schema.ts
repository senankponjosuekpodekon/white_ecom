import { z } from "@medusajs/framework/zod"

// What each section type accepts. Returned to agents so they can write a theme
// without reading the storefront code.
export const SECTION_TYPES = {
  slider: "Hero slides. blocks: slider_item {title, subheading, description, background, button_text, button_link}",
  "banner-with-slider": "Same as slider",
  "scrolling-promotion": "Ticker. settings {items: string[], background, text_color}",
  marquee: "Same as scrolling-promotion",
  "featured-collection": "Product grid. settings {title, collection, limit, view_all_text}",
  "collection-list": "Categories. settings {heading, limit}",
  "collection-tabs": "Tabbed product grids. blocks: tab {title, collection}",
  "feature-columns": "blocks: feature {icon, title, text}",
  features: "Same as feature-columns",
  about: "settings {layout, subheading, heading, text}",
  "image-with-text": "settings {image, image_position, heading, text, button_text, button_link}",
  "custom-content": "blocks: {text}",
  collapsible: "FAQ. blocks: collapsible_row {title, content}",
  "m-collapsible": "Same as collapsible",
  faq: "Same as collapsible",
  testimonials: "Real customer reviews only. settings {source: 'manual'|'reviews'}",
  header: "Handled by the site layout",
  footer: "Handled by the site layout",
} as const

const LINK_KEY = /(link|url|href|image|background|video)$/i
const SAFE_LINK = /^($|\/(?!\/)|#|https:\/\/|mailto:|tel:)/i

function findUnsafeLink(value: unknown, key = ""): string | undefined {
  if (typeof value === "string") {
    if (value.length > 5000) return `"${key}" is longer than 5000 characters`
    if (LINK_KEY.test(key) && !SAFE_LINK.test(value.trim())) {
      return `"${key}" must be a relative path or an https URL`
    }
    return undefined
  }
  if (value && typeof value === "object") {
    for (const [childKey, child] of Object.entries(value)) {
      const problem = findUnsafeLink(child, Array.isArray(value) ? key : childKey)
      if (problem) return problem
    }
  }
  return undefined
}

const settings = z.record(z.string(), z.unknown())

const section = z
  .object({
    id: z.string().regex(/^[a-z0-9_-]{1,80}$/i),
    type: z.enum(Object.keys(SECTION_TYPES) as [string, ...string[]]),
    enabled: z.boolean().optional(),
    design: z.string().max(40).optional(),
    settings: settings.optional(),
    blocks: z
      .record(z.string(), z.object({ type: z.string().max(40), settings: settings.optional() }))
      .optional(),
    block_order: z.array(z.string()).optional(),
  })
  .strict()

export const localeSchema = z.string().regex(/^[a-z]{2}$/)

export const sectionsSchema = z
  .array(section)
  .max(40)
  .superRefine((sections, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message })
    const ids = new Set(sections.map((s) => s.id))
    if (ids.size !== sections.length) fail("Section ids must be unique")
    if (JSON.stringify(sections).length > 200_000) fail("Theme is too large")
    for (const s of sections) {
      for (const key of s.block_order ?? []) {
        if (!s.blocks?.[key]) fail(`Section ${s.id}: unknown block ${key}`)
      }
      if (
        ["scrolling-promotion", "marquee"].includes(s.type) &&
        s.settings?.items !== undefined &&
        (!Array.isArray(s.settings.items) || s.settings.items.some((item) => typeof item !== "string"))
      ) {
        fail(`Section ${s.id}: "items" must be a string array`)
      }
      const problem = findUnsafeLink({ settings: s.settings, blocks: s.blocks })
      if (problem) fail(`Section ${s.id}: ${problem}`)
    }
  })

export type ThemeSection = z.infer<typeof section>
