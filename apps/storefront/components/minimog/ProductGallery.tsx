"use client"

import { useState } from "react"
import Image from "next/image"

export function MinimogProductGallery({
  images,
  title,
}: {
  images: string[]
  title: string
}) {
  const [active, setActive] = useState(0)
  const current = images[active]

  return (
    <div>
      <div className="relative h-96 overflow-hidden bg-neutral-100 md:h-[500px]">
        {current ? (
          <Image
            src={current}
            alt={title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
            unoptimized
            priority
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-6xl font-bold text-neutral-300">
            {title.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {images.slice(0, 5).map((url, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Image ${i + 1}`}
              className={`relative aspect-square overflow-hidden bg-neutral-100 ${
                i === active ? "ring-2 ring-neutral-900" : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image src={url} alt="" fill className="object-cover" unoptimized />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
