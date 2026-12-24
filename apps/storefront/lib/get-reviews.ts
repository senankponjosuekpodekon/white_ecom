import { unstable_cache } from "next/cache"
import { tenantKey } from "#tenant"
import { medusaClient } from "./medusa-client"

export type StoreReview = {
  id: string
  author_name: string
  rating: number
  title?: string | null
  content: string
  created_at?: string
}

const fetchLatestReviews = unstable_cache(
  async (limit: number, key: string) => {
    const data = await medusaClient.client.fetch<{
      reviews: StoreReview[]
      count?: number
    }>(`/store/reviews?latest=true&limit=${limit}`, {
      method: "GET",
      headers: { "x-publishable-api-key": key },
    })
    return data.reviews ?? []
  },
  ["latest-reviews"],
  { revalidate: 60, tags: ["reviews"] }
)

export async function getLatestReviews(limit = 6): Promise<StoreReview[]> {
  return fetchLatestReviews(limit, await tenantKey())
}
