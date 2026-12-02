import Image from "next/image"
import Link from "next/link"
import { sanitizeHtml } from "@/lib/sanitize"
import type { MinimogSectionProps, MinimogBlock } from "./types"

type BlockSettings = {
  heading?: string
  subheading?: string
  text?: string
  content?: string
  image?: string
  image_link?: string
  button_text?: string
  button_link?: string
  alignment?: string
}

function renderBlock(block: MinimogBlock, key: string) {
  const b = (block.settings ?? block) as BlockSettings
  const type = String(block.type ?? "text")

  switch (type) {
    case "heading":
    case "subheading":
      return (
        <h3 key={key} className="text-xl font-semibold md:text-2xl">
          {b.heading ?? b.subheading ?? b.text}
        </h3>
      )
    case "image":
      if (!b.image) return null
      return (
        <div key={key} className="relative mx-auto aspect-video max-w-3xl overflow-hidden">
          <Image src={b.image} alt={b.heading ?? ""} fill className="object-cover" unoptimized />
        </div>
      )
    case "button":
      if (!b.button_text) return null
      return (
        <div key={key}>
          <Link
            href={b.button_link || "#"}
            className="inline-block border border-neutral-900 px-8 py-3 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-neutral-900 hover:text-white"
          >
            {b.button_text}
          </Link>
        </div>
      )
    case "text":
    case "richtext":
    default:
      return (
        <div
          key={key}
          className="prose prose-sm mx-auto max-w-3xl text-neutral-700"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(b.text ?? b.content ?? "") }}
        />
      )
  }
}

export function MinimogCustomContent({ id, settings, blocks, blockOrder }: MinimogSectionProps) {
  const s = settings as { heading?: string; container?: string }
  const keys = blockOrder ?? Object.keys(blocks ?? {})

  return (
    <section id={id} className="m-section m-custom-content py-12">
      <div className={`mx-auto px-4 sm:px-6 lg:px-8 ${s.container === "container" ? "container" : "container-fluid"}`}>
        {s.heading && (
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-semibold md:text-3xl">{s.heading}</h2>
          </div>
        )}
        <div className="flex flex-col items-center gap-6 text-center">
          {keys.map((key) => blocks?.[key] && renderBlock(blocks[key], key))}
        </div>
      </div>
    </section>
  )
}
