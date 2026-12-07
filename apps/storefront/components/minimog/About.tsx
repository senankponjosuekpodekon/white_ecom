import Image from "next/image"
import Link from "next/link"
import { getStoreConfig } from "@/lib/get-store-config"
import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps } from "./types"
import type { LocalizedContent } from "@/lib/content"

type AboutSettings = {
  heading?: string
  title?: string
  subheading?: string
  text?: string
  image?: string
  button_text?: string
  button_link?: string
  layout?: string // "text" | "split"
  image_position?: string // "left" | "right" (split only)
}

// About section: tenant "about" content first (AI-generated at delivery),
// section settings as override/fallback.
export async function MinimogAbout({
  id,
  settings,
  locale,
}: MinimogSectionProps) {
  const s = (settings ?? {}) as AboutSettings
  const config = await getStoreConfig()
  const loc = locale ?? "fr"
  const localized = (config.content?.[loc] ?? config.content?.fr ?? {}) as LocalizedContent & {
    about?: { title?: string; text?: string; description?: string }
  }

  const about = (localized.about ?? localized.valueProposition ?? {}) as {
    title?: string
    text?: string
    description?: string
  }
  const heading = s.heading ?? s.title ?? about.title ?? "À propos"
  const text = s.text ?? about.text ?? about.description
  const split = s.layout === "split" || !!s.image
  const imageLeft = s.image_position !== "right"

  const textBlock = (
    <div className={split ? "" : "mx-auto max-w-3xl text-center"}>
      {s.subheading && (
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
          {s.subheading}
        </p>
      )}
      <h2 className="text-2xl font-semibold md:text-3xl">{heading}</h2>
      {text && (
        <div
          className="prose prose-sm mt-4 text-neutral-600 md:prose-base"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }}
        />
      )}
      {s.button_text && (
        <Link
          href={s.button_link || "#"}
          className="mt-6 inline-block border border-neutral-900 px-8 py-3 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-neutral-900 hover:text-white"
        >
          {s.button_text}
        </Link>
      )}
    </div>
  )

  return (
    <section id={id} className="m-section m-about py-14">
      <div className="container mx-auto px-4">
        {split && s.image ? (
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div className={imageLeft ? "md:order-1" : "md:order-2"}>
              <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                <Image
                  src={s.image}
                  alt={heading}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            </div>
            <div className={imageLeft ? "md:order-2" : "md:order-1"}>{textBlock}</div>
          </div>
        ) : (
          textBlock
        )}
      </div>
    </section>
  )
}
