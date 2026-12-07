import Link from "next/link"
import { getStoreConfig } from "@/lib/get-store-config"
import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps } from "./types"
import type { Locale } from "@/i18n"
import type { LocalizedContent } from "@/lib/content"

type FooterSettings = {
  show_social?: boolean
  newsletter?: boolean
  brand_name?: string
  brand_description?: string
  copyright?: string
  columns?: number
}

type FooterLink = { label?: string; text?: string; href?: string; url?: string }
type ColumnBlock = {
  type?: string
  title?: string
  heading?: string
  text?: string
  links?: Array<FooterLink | string>
  links_text?: string
  show_contact?: boolean
  newsletter?: boolean
}

// "Label | /href" or "Label|https://…" per line in a textarea-friendly field.
function parseLinksText(text?: string): Array<{ label: string; href: string }> {
  if (!text) return []
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, href] = line.split("|").map((s) => s.trim())
      return { label: label ?? "", href: href ?? "#" }
    })
    .filter((l) => l.label)
}

function normalizeLinks(block: ColumnBlock): Array<{ label: string; href: string }> {
  const fromArray = (block.links ?? [])
    .map((l) =>
      typeof l === "string"
        ? { label: l.split("|")[0]?.trim() ?? l, href: l.split("|")[1]?.trim() ?? "#" }
        : { label: l.label ?? l.text ?? "", href: l.href ?? l.url ?? "#" }
    )
    .filter((l) => l.label)
  return fromArray.length ? fromArray : parseLinksText(block.links_text)
}

function ColumnLinks({
  title,
  links,
  locale,
}: {
  title?: string
  links: Array<{ label: string; href: string }>
  locale: string
}) {
  if (!links.length) return null
  return (
    <div>
      {title && <h4 className="mb-4 font-bold">{title}</h4>}
      <ul className="space-y-2 text-sm text-gray-400">
        {links.map((l, i) => (
          <li key={i}>
            {l.href.startsWith("http") || l.href.startsWith("mailto") ? (
              <a href={l.href} className="hover:text-white" target="_blank" rel="noreferrer">
                {l.label}
              </a>
            ) : (
              <Link href={`/${locale}${l.href}`} className="hover:text-white">
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export async function MinimogFooter({ id, settings, blocks, blockOrder, locale }: MinimogSectionProps) {
  const s = (settings ?? {}) as FooterSettings
  const { show_social = true } = s
  const config = await getStoreConfig()
  const loc = (locale ?? "fr") as Locale
  const localized = (config.content?.[loc] ?? config.content?.fr ?? {}) as LocalizedContent
  const contact = localized.contact ?? {}
  const footerContent = localized.footer ?? {}
  const social: Array<{ name: string; url: string }> = contact.social ?? []

  const brandName = s.brand_name ?? config.name
  const brandDescription =
    s.brand_description ?? footerContent.text ?? localized.site?.description

  // Blocks = custom columns in block_order. Without blocks, sensible default
  // columns are built from the tenant content.
  const columnBlocks: ColumnBlock[] = []
  for (const key of blockOrder ?? Object.keys(blocks ?? {})) {
    const b = blocks?.[key]
    const set = (b?.settings ?? b) as ColumnBlock | undefined
    if (set) {
      columnBlocks.push({ ...set, type: (b?.type as string | undefined) ?? set.type })
    }
  }

  const policyLinks: Array<{ label: string; href: string }> = [
    { label: "Livraison", href: "/p/livraison" },
    { label: "Retours", href: "/p/retours" },
    { label: "Confidentialité", href: "/privacy" },
    { label: "CGV", href: "/terms" },
  ]

  const defaultColumns: ColumnBlock[] = [
    {
      type: "menu",
      title: "Boutique",
      links: [
        { label: "Catalogue", href: "/minimog/products" },
        { label: "Collections", href: "/minimog/collections" },
        { label: "Panier", href: "/minimog/cart" },
      ],
    },
    { type: "menu", title: "Politiques", links: policyLinks },
    {
      type: "info",
      title: "Contact",
      show_contact: true,
      newsletter: s.newsletter !== false,
    },
  ]

  const columns = columnBlocks.length ? columnBlocks : defaultColumns

  return (
    <footer id={id} className="bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <h4 className="mb-4 font-bold">{brandName}</h4>
            {brandDescription && (
              <p
                className="text-sm text-gray-400"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(brandDescription) }}
              />
            )}
            {show_social && social.length > 0 && (
              <ul className="mt-4 flex gap-4 text-sm text-gray-400">
                {social.map((soc, i) => (
                  <li key={i}>
                    <a href={soc.url} target="_blank" rel="noreferrer" className="hover:text-white">
                      {soc.name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {columns.map((col, i) => {
            if (col.type === "info") {
              return (
                <div key={i}>
                  {(col.title ?? col.heading) && (
                    <h4 className="mb-4 font-bold">{col.title ?? col.heading}</h4>
                  )}
                  <ul className="space-y-2 text-sm text-gray-400">
                    {contact.email && (
                      <li>
                        <a href={`mailto:${contact.email}`} className="hover:text-white">
                          {contact.email}
                        </a>
                      </li>
                    )}
                    {contact.phone && <li>{contact.phone}</li>}
                    {contact.address && <li>{contact.address}</li>}
                    {contact.hours && <li>{contact.hours}</li>}
                    {col.text && (
                      <li
                        className="prose prose-sm prose-invert"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(col.text) }}
                      />
                    )}
                  </ul>
                  {(col.newsletter ?? s.newsletter) && (
                    <div className="mt-4">
                      <input
                        type="email"
                        placeholder="E-Mail"
                        className="w-full rounded bg-gray-800 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  )}
                </div>
              )
            }
            return (
              <ColumnLinks
                key={i}
                title={col.title ?? col.heading}
                links={normalizeLinks(col)}
                locale={loc}
              />
            )
          })}
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-gray-800 pt-8 text-sm text-gray-500 md:flex-row md:items-center md:justify-between">
          <p>
            {s.copyright ?? `© ${new Date().getFullYear()} ${brandName}`}
          </p>
          {(footerContent.links?.length ?? 0) > 0 && (
            <ul className="flex flex-wrap gap-4">
              {(footerContent.links ?? []).map((l: { label: string; href: string }, i: number) => (
                <li key={i}>
                  <Link href={`/${loc}${l.href}`} className="hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  )
}
