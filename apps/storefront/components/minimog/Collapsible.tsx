"use client"

import { useState } from "react"
import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps } from "./types"

type RowSettings = {
  title?: string
  question?: string
  content?: string
  answer?: string
}

export type FaqLayout = "accordion" | "multi" | "grid"

function Plus({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-45" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function MinimogCollapsible({ id, settings, blocks, blockOrder }: MinimogSectionProps) {
  const s = settings as {
    heading?: string
    title?: string
    subheading?: string
    layout?: string
  }
  const items: RowSettings[] = (blockOrder ?? Object.keys(blocks ?? {}))
    .map((key) => (blocks?.[key]?.settings ?? blocks?.[key]) as RowSettings | undefined)
    .filter((b): b is RowSettings => !!b && !!(b.title ?? b.question))

  const [open, setOpen] = useState(0)
  const [openSet, setOpenSet] = useState<Set<number>>(new Set([0]))
  const heading = s.heading ?? s.title
  const layout: FaqLayout =
    s.layout === "multi" || s.layout === "grid" ? s.layout : "accordion"

  const toggleMulti = (i: number) =>
    setOpenSet((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  return (
    <section id={id} className="m-section m-collapsible py-12">
      <div className="container mx-auto max-w-3xl px-4">
        {s.subheading && (
          <p className="mb-2 text-center text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
            {s.subheading}
          </p>
        )}
        {heading && <h2 className="mb-8 text-center text-2xl font-semibold md:text-3xl">{heading}</h2>}

        {layout === "grid" ? (
          <div className="grid gap-6 md:grid-cols-2">
            {items.map((item, i) => (
              <div key={i} className="rounded-lg border border-neutral-200 p-5">
                <h3 className="text-sm font-semibold">{item.title ?? item.question}</h3>
                <div
                  className="prose prose-sm mt-2 text-neutral-600"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content ?? item.answer ?? "") }}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {items.map((item, i) => {
              const isOpen = layout === "multi" ? openSet.has(i) : open === i
              return (
                <div key={i}>
                  <button
                    type="button"
                    onClick={() => (layout === "multi" ? toggleMulti(i) : setOpen(open === i ? -1 : i))}
                    className="flex w-full items-center justify-between py-4 text-left text-sm font-medium"
                    aria-expanded={isOpen}
                  >
                    {item.title ?? item.question}
                    <Plus open={isOpen} />
                  </button>
                  {isOpen && (
                    <div
                      className="prose prose-sm pb-4 text-neutral-600"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content ?? item.answer ?? "") }}
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
