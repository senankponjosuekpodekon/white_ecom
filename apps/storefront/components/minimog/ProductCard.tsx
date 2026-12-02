"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { addToCartAction } from "@/lib/actions/cart"
import { addToCart } from "@/lib/analytics"
import { formatPrice } from "@/lib/format"
import { isInWishlist, toggleWishlist } from "@/lib/wishlist"
import type { Product } from "@/lib/types"

export type MinimogProductCardLabels = {
  addToCart: string
  wishlist: string
  soldOut: string
}

const defaultLabels: MinimogProductCardLabels = {
  addToCart: "Ajout rapide",
  wishlist: "Ajouter aux favoris",
  soldOut: "Épuisé",
}

export function MinimogProductCard({
  product,
  locale,
  labels,
  showDescription = true,
}: {
  product: Product
  locale: string
  labels?: Partial<MinimogProductCardLabels>
  showDescription?: boolean
}) {
  const l = { ...defaultLabels, ...labels }
  const [pending, setPending] = useState(false)
  const [inWishlist, setInWishlist] = useState(() => isInWishlist(product.id))

  const variant = product.variants?.[0]
  const calculated = variant?.calculated_price
  const price = variant?.prices?.[0]
  const amount = calculated?.calculated_amount ?? price?.amount
  const currency = calculated?.currency_code ?? price?.currency_code ?? "EUR"
  const compareAt =
    calculated?.original_amount && calculated.original_amount > (calculated.calculated_amount ?? 0)
      ? calculated.original_amount
      : null
  const soldOut =
    variant?.manage_inventory === true &&
    typeof variant?.inventory_quantity === "number" &&
    variant.inventory_quantity <= 0

  const images = product.images ?? []
  const mainImage = product.thumbnail ?? images[0]?.url
  const hoverImage = images.find((img) => img?.url && img.url !== mainImage)?.url

  async function quickAdd() {
    if (!variant || pending) return
    setPending(true)
    try {
      const formData = new FormData()
      formData.set("variantId", variant.id)
      formData.set("quantity", "1")
      await addToCartAction(formData)
      addToCart({
        item_id: variant.id,
        item_name: product.title,
        price: amount ?? 0,
        currency,
        quantity: 1,
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="m-product-card group relative flex flex-col bg-white">
      <div className="m-product-card__media relative overflow-hidden bg-neutral-100">
        <Link
          href={`/${locale}/minimog/products/${product.handle}`}
          aria-label={product.title}
          className="block aspect-square"
        >
          {mainImage ? (
            <>
              <Image
                src={mainImage}
                alt={product.title}
                fill
                className="object-cover transition-opacity duration-300"
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                unoptimized
              />
              {hoverImage && (
                <Image
                  src={hoverImage}
                  alt={product.title}
                  fill
                  className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                  unoptimized
                />
              )}
            </>
          ) : (
            <span className="flex h-full w-full items-center justify-center text-4xl font-bold text-neutral-300">
              {product.title.charAt(0).toUpperCase()}
            </span>
          )}
        </Link>

        {soldOut && (
          <span className="absolute left-3 top-3 bg-neutral-900 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-white">
            {l.soldOut}
          </span>
        )}
        {compareAt && !soldOut && (
          <span className="absolute left-3 top-3 bg-red-600 px-2.5 py-1 text-xs font-medium text-white">
            -{Math.round((1 - (amount ?? 0) / compareAt) * 100)}%
          </span>
        )}

        <div className="absolute right-3 top-3 flex flex-col gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <button
            type="button"
            aria-label={l.wishlist}
            onClick={() => setInWishlist(toggleWishlist(product.id).includes(product.id))}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow hover:bg-neutral-100"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill={inWishlist ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={l.addToCart}
            onClick={quickAdd}
            disabled={soldOut || pending}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow hover:bg-neutral-100 disabled:opacity-40"
          >
            {pending ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.25" />
                <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1.5" />
                <circle cx="19" cy="21" r="1.5" />
                <path d="M2 3h3l2.6 12.6a2 2 0 0 0 2 1.4h8.7a2 2 0 0 0 2-1.6L22 7H6" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="m-product-card__content flex flex-1 flex-col gap-1 px-1 pt-4 text-left">
        <h3 className="text-sm font-medium leading-snug">
          <Link href={`/${locale}/minimog/products/${product.handle}`} className="hover:underline">
            {product.title}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">{amount != null ? formatPrice(amount, currency) : ""}</span>
          {compareAt && (
            <s className="text-sm text-neutral-400">{formatPrice(compareAt, currency)}</s>
          )}
        </div>
        {showDescription && product.description && (
          <p className="mt-1 line-clamp-2 text-xs text-neutral-500">{product.description}</p>
        )}
        <button
          type="button"
          onClick={quickAdd}
          disabled={soldOut || pending}
          className="mt-3 w-full border border-neutral-900 py-2 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-neutral-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {soldOut ? l.soldOut : l.addToCart}
        </button>
      </div>
    </div>
  )
}
