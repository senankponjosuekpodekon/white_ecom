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

export function MinimogCollapsible({ id, settings, blocks, blockOrder }: MinimogSectionProps) {
  const s = settings as { heading?: string; title?: string }
  const items: RowSettings[] = (blockOrder ?? Object.keys(blocks ?? {}))
    .map((key) => (blocks?.[key]?.settings ?? blocks?.[key]) as RowSettings | undefined)
    .filter((b): b is RowSettings => !!b && !!(b.title ?? b.question))

  const [open, setOpen] = useState(0)
  const heading = s.heading ?? s.title

  return (
    <section id={id} className="m-section m-collapsible py-12">
      <div className="container mx-auto max-w-3xl px-4">
        {heading && <h2 className="mb-8 text-center text-2xl font-semibold md:text-3xl">{heading}</h2>}
        <div className="divide-y divide-neutral-200 border-y border-neutral-200">
          {items.map((item, i) => (
            <div key={i}>
              <button
                type="button"
                onClick={() => setOpen(open === i ? -1 : i)}
                className="flex w-full items-center justify-between py-4 text-left text-sm font-medium"
                aria-expanded={open === i}
              >
                {item.title ?? item.question}
                <svg
                  viewBox="0 0 24 24"
                  className={`h-4 w-4 shrink-0 transition-transform ${open === i ? "rotate-45" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              {open === i && (
                <div
                  className="prose prose-sm pb-4 text-neutral-600"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content ?? item.answer ?? "") }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
