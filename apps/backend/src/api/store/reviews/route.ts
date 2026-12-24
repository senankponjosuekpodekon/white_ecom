import { z } from "@medusajs/framework/zod"
import {
  MedusaRequest,
  MedusaResponse,
  MedusaStoreRequest,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { REVIEW_MODULE } from "../../../modules/review"
import type ReviewModuleService from "../../../modules/review/service"
import { isVerifiedPurchase } from "../../../utils/verified-purchase"
import { channelProductIds } from "../../../utils/channel-products"
import { createReviewWorkflow } from "../../../workflows/review/create-review"

const createSchema = z.object({
  product_id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  author_name: z.string().min(1).max(120),
  title: z.string().max(200).optional(),
  content: z.string().min(1).max(5000),
})

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const productId = req.query.product_id as string | undefined
  const service = req.scope.resolve<ReviewModuleService>(REVIEW_MODULE)

  // Latest approved reviews across the publishable key's products — used by
  // storefront sections (e.g. testimonials) instead of per-product reviews.
  if (!productId && req.query.latest === "true") {
    const salesChannelIds =
      (req as MedusaStoreRequest).publishable_key_context?.sales_channel_ids ??
      []
    if (!salesChannelIds.length) {
      res.json({ reviews: [], count: 0 })
      return
    }
    const productIds = await channelProductIds(req.scope, salesChannelIds)
    if (!productIds.length) {
      res.json({ reviews: [], count: 0 })
      return
    }
    const limit = Math.min(Number(req.query.limit) || 6, 20)
    const reviews = await service.listReviews(
      { product_id: productIds, status: "approved" },
      { order: { created_at: "DESC" }, take: limit }
    )
    res.json({
      reviews: reviews.map((r) => ({
        id: r.id,
        author_name: r.author_name,
        rating: r.rating,
        title: r.title,
        content: r.content,
        verified_purchase: r.verified_purchase,
        created_at: r.created_at,
      })),
      count: reviews.length,
    })
    return
  }

  if (!productId) {
    res.status(400).json({ message: "product_id is required" })
    return
  }

  const reviews = await service.listReviews(
    { product_id: productId, status: "approved" },
    { order: { created_at: "DESC" } }
  )

  const count = reviews.length
  const avg =
    count > 0
      ? Math.round(
          (reviews.reduce((sum, r) => sum + Number(r.rating), 0) / count) * 10
        ) / 10
      : null

  res.json({
    reviews: reviews.map((r) => ({
      id: r.id,
      author_name: r.author_name,
      rating: r.rating,
      title: r.title,
      content: r.content,
      verified_purchase: r.verified_purchase,
      created_at: r.created_at,
    })),
    count,
    rating_average: avg,
  })
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parse = createSchema.safeParse(req.body)
  if (!parse.success) {
    res.status(400).json({
      message: "Invalid review payload",
      issues: parse.error.issues.map((i) => i.message),
    })
    return
  }

  // Verify the product exists and is published to avoid orphan reviews.
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id"],
    filters: { id: parse.data.product_id, status: "published" },
  })
  if (!products?.length) {
    res.status(404).json({ message: "Product not found" })
    return
  }

  const authContext = (req as any).auth_context
  const customerId =
    authContext?.actor_type === "customer" ? authContext.actor_id : null

  const { result: review } = await createReviewWorkflow(req.scope).run({
    input: {
      product_id: parse.data.product_id,
      customer_id: customerId,
      author_name: parse.data.author_name,
      rating: parse.data.rating,
      title: parse.data.title ?? null,
      content: parse.data.content,
      verified_purchase: customerId
        ? await isVerifiedPurchase(req.scope, customerId, parse.data.product_id)
        : false,
    },
  })

  res.status(201).json({ review: { id: review.id, status: review.status } })
}
