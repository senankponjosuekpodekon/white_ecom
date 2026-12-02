"use client"

import { useEffect, useState } from "react"
import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps } from "./types"

type TestimonialSettings = {
  quote?: string
  content?: string
  author?: string
  name?: string
  role?: string
  position?: string
  rating?: number
  avatar?: string
}

type TestimonialsSettings = {
  heading?: string
  title?: string
  subheading?: string
  autoplay?: boolean
  autoplay_speed?: number
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex justify-center gap-0.5 text-amber-400">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="h-4 w-4" fill={i <= rating ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
        </svg>
      ))}
    </span>
  )
}

export function MinimogTestimonials({ id, settings, blocks, blockOrder }: MinimogSectionProps) {
  const s = settings as TestimonialsSettings
  const items: TestimonialSettings[] = (blockOrder ?? Object.keys(blocks ?? {}))
    .map((key) => (blocks?.[key]?.settings ?? blocks?.[key]) as TestimonialSettings | undefined)
    .filter((b): b is TestimonialSettings => !!b)

  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!s.autoplay || items.length < 2) return
    const t = setInterval(() => setIndex((i) => (i + 1) % items.length), (s.autoplay_speed ?? 5) * 1000)
    return () => clearInterval(t)
  }, [s.autoplay, s.autoplay_speed, items.length])

  const heading = s.heading ?? s.title
  const active = items[index]

  return (
    <section id={id} className="m-section m-testimonials bg-neutral-50 py-14">
      <div className="container mx-auto max-w-3xl px-4 text-center">
        {s.subheading && (
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
            {s.subheading}
          </p>
        )}
        {heading && <h2 className="mb-8 text-2xl font-semibold md:text-3xl">{heading}</h2>}

        {items.length === 0 ? (
          <p className="text-sm text-neutral-400">Aucun témoignage.</p>
        ) : (
          <>
            <div className="min-h-[160px]">
              <Stars rating={active.rating ?? 5} />
              <blockquote
                className="mt-4 text-lg leading-relaxed text-neutral-800"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(active.quote ?? active.content ?? "") }}
              />
              {(active.author ?? active.name) && (
                <p className="mt-4 text-sm font-semibold">
                  {active.author ?? active.name}
                  {(active.role ?? active.position) && (
                    <span className="ml-1 font-normal text-neutral-500">— {active.role ?? active.position}</span>
                  )}
                </p>
              )}
            </div>
            {items.length > 1 && (
              <div className="mt-6 flex justify-center gap-2">
                {items.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Témoignage ${i + 1}`}
                    onClick={() => setIndex(i)}
                    className={`h-2 w-2 rounded-full transition-colors ${i === index ? "bg-neutral-900" : "bg-neutral-300"}`}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
