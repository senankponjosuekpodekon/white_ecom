import Image from "next/image"
import Link from "next/link"
import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps } from "./types"

type Settings = {
  image?: string
  image_position?: string // "left" | "right"
  heading?: string
  title?: string
  subheading?: string
  text?: string
  content?: string
  button_text?: string
  button_link?: string
  second_button_text?: string
  second_button_link?: string
  image_ratio?: string // "square" | "video" | "portrait"
}

const RATIOS: Record<string, string> = {
  square: "aspect-square",
  video: "aspect-video",
  portrait: "aspect-[3/4]",
}

export function MinimogImageWithText({ id, settings }: MinimogSectionProps) {
  const s = (settings ?? {}) as Settings
  const imageLeft = s.image_position !== "right"
  const heading = s.heading ?? s.title

  return (
    <section id={id} className="m-section m-image-with-text py-12">
      <div className="container mx-auto px-4">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div className={imageLeft ? "md:order-1" : "md:order-2"}>
            {s.image && (
              <div
                className={`relative overflow-hidden bg-neutral-100 ${RATIOS[s.image_ratio ?? ""] ?? "aspect-[4/3]"}`}
              >
                <Image
                  src={s.image}
                  alt={heading ?? ""}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            )}
          </div>
          <div className={imageLeft ? "md:order-2" : "md:order-1"}>
            {s.subheading && (
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                {s.subheading}
              </p>
            )}
            {heading && <h2 className="text-2xl font-semibold md:text-3xl">{heading}</h2>}
            {(s.text ?? s.content) && (
              <div
                className="prose prose-sm mt-4 text-neutral-600 md:prose-base"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(s.text ?? s.content ?? "") }}
              />
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {s.button_text && (
                <Link
                  href={s.button_link || "#"}
                  className="inline-block bg-neutral-900 px-8 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-neutral-700"
                >
                  {s.button_text}
                </Link>
              )}
              {s.second_button_text && (
                <Link
                  href={s.second_button_link || "#"}
                  className="inline-block border border-neutral-900 px-8 py-3 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-neutral-900 hover:text-white"
                >
                  {s.second_button_text}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
