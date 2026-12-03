"use client"

import { useEffect, useState } from "react"
import { sanitizeHtml } from "@/lib/sanitize"

export type TestimonialItem = {
  quote?: string
  author?: string
  role?: string
  rating?: number
  avatar?: string
}

export type TestimonialsLayout = "carousel" | "grid" | "list"

function Stars({ rating, centered = true }: { rating: number; centered?: boolean }) {
  return (
    <span className={`flex gap-0.5 text-amber-400 ${centered ? "justify-center" : ""}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="h-4 w-4" fill={i <= rating ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
        </svg>
      ))}
    </span>
  )
}

function Author({ item, centered = true }: { item: TestimonialItem; centered?: boolean }) {
  if (!item.author) return null
  return (
    <p className={`text-sm font-semibold ${centered ? "" : "text-left"}`}>
      {item.author}
      {item.role && (
        <span className="ml-1 font-normal text-neutral-500">— {item.role}</span>
      )}
    </p>
  )
}

export function MinimogTestimonials({
  id,
  heading,
  subheading,
  items,
  layout = "carousel",
  autoplay = false,
  autoplaySpeed = 5,
  emptyLabel = "Aucun témoignage.",
}: {
  id?: string
  heading?: string
  subheading?: string
  items: TestimonialItem[]
  layout?: TestimonialsLayout
  autoplay?: boolean
  autoplaySpeed?: number
  emptyLabel?: string
}) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!autoplay || items.length < 2) return
    const t = setInterval(
      () => setIndex((i) => (i + 1) % items.length),
      autoplaySpeed * 1000
    )
    return () => clearInterval(t)
  }, [autoplay, autoplaySpeed, items.length])

  const active = items[index]

  return (
    <section id={id} className="m-section m-testimonials bg-neutral-50 py-14">
      <div className="container mx-auto max-w-5xl px-4">
        <div className={layout === "list" ? "text-left" : "text-center"}>
          {subheading && (
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
              {subheading}
            </p>
          )}
          {heading && <h2 className="mb-8 text-2xl font-semibold md:text-3xl">{heading}</h2>}
        </div>

        {items.length === 0 ? (
          <p className="text-center text-sm text-neutral-400">{emptyLabel}</p>
        ) : layout === "grid" ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => (
              <figure key={i} className="rounded-lg bg-white p-6 shadow-sm">
                <Stars rating={item.rating ?? 5} centered={false} />
                <blockquote
                  className="mt-3 text-sm leading-relaxed text-neutral-800"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.quote ?? "") }}
                />
                <figcaption className="mt-4">
                  <Author item={item} centered={false} />
                </figcaption>
              </figure>
            ))}
          </div>
        ) : layout === "list" ? (
          <div className="mx-auto max-w-3xl divide-y divide-neutral-200">
            {items.map((item, i) => (
              <figure key={i} className="py-6">
                <div className="flex items-start justify-between gap-4">
                  <blockquote
                    className="text-base leading-relaxed text-neutral-800"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.quote ?? "") }}
                  />
                  <Stars rating={item.rating ?? 5} centered={false} />
                </div>
                <figcaption className="mt-2">
                  <Author item={item} centered={false} />
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl text-center">
            <div className="min-h-[160px]">
              <Stars rating={active.rating ?? 5} />
              <blockquote
                className="mt-4 text-lg leading-relaxed text-neutral-800"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(active.quote ?? "") }}
              />
              <div className="mt-4">
                <Author item={active} />
              </div>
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
          </div>
        )}
      </div>
    </section>
  )
}
