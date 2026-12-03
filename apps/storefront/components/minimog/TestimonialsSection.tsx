import { getLatestReviews } from "@/lib/get-reviews"
import type { MinimogSectionProps } from "./types"
import {
  MinimogTestimonials,
  type TestimonialItem,
  type TestimonialsLayout,
} from "./Testimonials"

type TestimonialsSettings = {
  heading?: string
  title?: string
  subheading?: string
  autoplay?: boolean
  autoplay_speed?: number
  layout?: string
  // "manual" (blocks), "reviews" (real approved reviews), or "auto"
  // (reviews when present, blocks otherwise)
  source?: string
  limit?: number
}

const LAYOUTS: TestimonialsLayout[] = ["carousel", "grid", "list"]

export async function MinimogTestimonialsSection({
  id,
  settings,
  blocks,
  blockOrder,
}: MinimogSectionProps) {
  const s = settings as TestimonialsSettings
  const source = s.source ?? "manual"
  const limit = Math.min(s.limit ?? 6, 20)

  const manualItems: TestimonialItem[] = []
  for (const key of blockOrder ?? Object.keys(blocks ?? {})) {
    const b = (blocks?.[key]?.settings ?? blocks?.[key]) as
      | Record<string, unknown>
      | undefined
    if (!b) continue
    manualItems.push({
      quote: (b.quote ?? b.content) as string | undefined,
      author: (b.author ?? b.name) as string | undefined,
      role: (b.role ?? b.position) as string | undefined,
      rating: typeof b.rating === "number" ? b.rating : undefined,
      avatar: b.avatar as string | undefined,
    })
  }

  let items = manualItems
  if (source === "reviews" || source === "auto") {
    try {
      const reviews = await getLatestReviews(limit)
      if (reviews.length) {
        items = reviews.map((r) => ({
          quote: r.title ? `<strong>${r.title}</strong> — ${r.content}` : r.content,
          author: r.author_name,
          rating: r.rating,
        }))
      } else if (source === "reviews") {
        items = manualItems
      }
    } catch {
      // API unavailable — fall back to manual blocks.
    }
  }

  const layout = (LAYOUTS as string[]).includes(s.layout ?? "")
    ? (s.layout as TestimonialsLayout)
    : "carousel"

  return (
    <MinimogTestimonials
      id={id}
      heading={s.heading ?? s.title}
      subheading={s.subheading}
      items={items}
      layout={layout}
      autoplay={!!s.autoplay}
      autoplaySpeed={s.autoplay_speed ?? 5}
    />
  )
}
