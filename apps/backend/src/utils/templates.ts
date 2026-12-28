// A store's design is data: a template picks colours, fonts and the order of the
// home page blocks. The pages themselves are the same for every store.
export type TemplateId = "classic" | "beauty" | "fashion" | "food"

type Template = {
  colors: Record<string, string>
  typography: { heading: string; body: string }
  sections: string[]
}

const SANS = "Inter, system-ui, sans-serif"
const SERIF = "Georgia, 'Times New Roman', serif"

export const TEMPLATES: Record<TemplateId, Template> = {
  classic: {
    colors: { primary: "#1f2937" },
    typography: { heading: SANS, body: SANS },
    sections: ["hero", "featured_products", "features", "social_proof"],
  },
  beauty: {
    colors: {
      primary: "#9d4e5c",
      background: "#fffaf7",
      surface: "#f8ede8",
      border: "#eadbd4",
    },
    typography: { heading: SERIF, body: SANS },
    sections: ["hero", "features", "featured_products", "social_proof"],
  },
  fashion: {
    colors: {
      primary: "#111111",
      background: "#ffffff",
      surface: "#f4f4f4",
      border: "#e2e2e2",
    },
    typography: { heading: SANS, body: SANS },
    sections: ["hero", "featured_products", "social_proof", "features"],
  },
  food: {
    colors: {
      primary: "#2f6b3a",
      background: "#fffdf6",
      surface: "#f3f1e2",
      border: "#e5e1c8",
    },
    typography: { heading: SERIF, body: SANS },
    sections: ["hero", "featured_products", "features", "social_proof"],
  },
}

export function templateFor(niche?: unknown): TemplateId {
  const id = String(niche ?? "") as TemplateId
  return id in TEMPLATES ? id : "classic"
}

/** Design settings stored on the store. A colour chosen by the merchant wins. */
export function templateDesign(id: TemplateId, primaryColor?: string) {
  const { colors, typography } = TEMPLATES[id]
  return {
    template: id,
    colors: { ...colors, ...(primaryColor ? { primary: primaryColor } : {}) },
    typography,
  }
}
