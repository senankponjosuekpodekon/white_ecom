import { getTranslations } from "next-intl/server";
import { medusaClient } from "@/lib/medusa-client";

type Review = {
  id: string;
  author_name: string;
  rating: number;
  content: string;
  verified_purchase?: boolean;
};

async function latestReviews(): Promise<Review[]> {
  try {
    const { reviews } = await medusaClient.client.fetch<{ reviews: Review[] }>(
      "/store/reviews",
      { method: "GET", query: { latest: "true", limit: 3 } }
    );
    return reviews ?? [];
  } catch {
    return [];
  }
}

/** Shows the merchant's own figures, else approved customer reviews, else nothing. */
export async function SocialProof({
  content,
}: {
  content?: { title?: string; stats?: Array<{ label: string; value: string }> };
}) {
  const t = await getTranslations("reviews");
  const stats = content?.stats ?? [];
  const reviews = stats.length ? [] : await latestReviews();
  if (!stats.length && !reviews.length) return null;

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[var(--color-background)]">
      <div className="max-w-6xl mx-auto">
        {content?.title && (
          <h2 className="text-3xl font-heading font-bold text-center mb-12 text-[var(--color-foreground)]">
            {content.title}
          </h2>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          {stats.map((stat) => (
            <div key={stat.label} className="card-design p-8">
              <p className="text-4xl font-bold text-[var(--color-primary)] mb-2">
                {stat.value}
              </p>
              <p className="text-[var(--color-muted)]">{stat.label}</p>
            </div>
          ))}
          {reviews.map((review) => (
            <figure key={review.id} className="card-design p-8">
              <p
                className="text-[var(--color-primary)] mb-3"
                role="img"
                aria-label={`${review.rating}/5`}
              >
                {"★".repeat(review.rating)}
                {"☆".repeat(Math.max(0, 5 - review.rating))}
              </p>
              <blockquote className="text-[var(--color-foreground)] mb-3">
                {review.content}
              </blockquote>
              <figcaption className="text-sm text-[var(--color-muted)]">
                {review.author_name}
                {review.verified_purchase && ` · ✓ ${t("verified")}`}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
