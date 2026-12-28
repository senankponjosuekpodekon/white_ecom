import sanitize from "sanitize-html";

// Tenant, product and AI-written HTML: parsed and rebuilt from an allow-list.
export function sanitizeHtml(input: string): string {
  if (!input) return "";
  return sanitize(input, {
    allowedTags: [
      "b", "i", "em", "strong", "u", "br", "p", "span", "a",
      "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel", "class"],
      "*": ["class"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.target
          ? { ...attribs, rel: "noopener noreferrer" }
          : attribs,
      }),
    },
  });
}
