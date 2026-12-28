import type { ReactElement } from "react"
import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps } from "./types"

type FeatureSettings = {
  icon?: string
  title?: string
  heading?: string
  text?: string
  content?: string
  link?: string
}

type SectionSettings = {
  heading?: string
  title?: string
  subheading?: string
  layout?: string // "grid" | "inline"
}

// Minimal icon set referenced by name in block settings.
const ICONS: Record<string, ReactElement> = {
  truck: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
      <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
      <path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
  card: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
      <rect x="1" y="4" width="22" height="16" rx="2" />
      <path d="M1 10h22" />
    </svg>
  ),
  headset: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
      <path d="M3 14v-3a9 9 0 0118 0v3" />
      <path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
      <path d="M23 4v6h-6M1 20v-6h6" />
      <path d="M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
      <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
    </svg>
  ),
}

function FeatureIcon({ name }: { name?: string }) {
  const icon = name && ICONS[name] ? ICONS[name] : ICONS.star
  return <span className="text-neutral-900">{icon}</span>
}

export function MinimogFeatureColumns({ id, settings, blocks, blockOrder }: MinimogSectionProps) {
  const s = (settings ?? {}) as SectionSettings
  const items: FeatureSettings[] = (blockOrder ?? Object.keys(blocks ?? {}))
    .map((key) => (blocks?.[key]?.settings ?? blocks?.[key]) as FeatureSettings | undefined)
    .filter((b): b is FeatureSettings => !!b && !!(b.title ?? b.heading))

  const heading = s.heading ?? s.title
  const grid = s.layout !== "inline"

  return (
    <section id={id} className="m-section m-feature-columns py-12">
      <div className="container mx-auto px-4">
        {s.subheading && (
          <p className="mb-2 text-center text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
            {s.subheading}
          </p>
        )}
        {heading && <h2 className="mb-8 text-center text-2xl font-semibold md:text-3xl">{heading}</h2>}

        <div
          className={
            grid
              ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
              : "flex flex-wrap items-start justify-center gap-8"
          }
        >
          {items.map((item, i) => (
            <div
              key={i}
              className={
                grid
                  ? "rounded-lg border border-neutral-200 p-6 text-center"
                  : "flex max-w-xs items-start gap-3 text-left"
              }
            >
              <div className={grid ? "mx-auto mb-3 w-fit" : "mt-0.5 shrink-0"}>
                <FeatureIcon name={item.icon} />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{item.title ?? item.heading}</h3>
                {(item.text ?? item.content) && (
                  <div
                    className="mt-1 text-sm text-neutral-600"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.text ?? item.content ?? "") }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
