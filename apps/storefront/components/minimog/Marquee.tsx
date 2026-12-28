import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps } from "./types"

type MarqueeSettings = {
  text?: string
  heading?: string
  items?: string[]
  speed?: number
  background?: string
  text_color?: string
}

export function MinimogMarquee({ id, settings, blocks, blockOrder }: MinimogSectionProps) {
  const s = settings as MarqueeSettings
  const fromBlocks = (blockOrder ?? Object.keys(blocks ?? {}))
    .map((key) => {
      const b = blocks?.[key]?.settings ?? blocks?.[key]
      return (b as { text?: string; heading?: string } | undefined)?.text ?? (b as { heading?: string } | undefined)?.heading
    })
    .filter((t): t is string => !!t)

  const configured = Array.isArray(s.items) ? s.items.filter((item) => typeof item === "string") : []
  const items = configured.length ? configured : fromBlocks.length ? fromBlocks : s.text ? [s.text] : []
  if (!items.length) return null

  const row = items.map((t) => sanitizeHtml(t))
  const repeated = [...row, ...row, ...row, ...row]

  return (
    <section
      id={id}
      className="m-section m-scrolling-promotion overflow-hidden py-3"
      style={{ background: s.background ?? "#111111", color: s.text_color ?? "#ffffff" }}
    >
      <div className="marquee-track whitespace-nowrap">
        {repeated.map((text, i) => (
          <span key={i} className="text-sm font-medium" dangerouslySetInnerHTML={{ __html: text }} />
        ))}
      </div>
    </section>
  )
}
