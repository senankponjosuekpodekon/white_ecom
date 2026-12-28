import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button, Badge } from "@medusajs/ui"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { title: "Avis clients", intro: "Modérez les avis produits soumis sur la boutique. Les avis en attente ne sont pas visibles publiquement.", pending: "En attente", approved: "Approuvés", rejected: "Rejetés", all: "Tous", badgePending: "En attente", badgeApproved: "Approuvé", badgeRejected: "Rejeté", loadFailed: "Impossible de charger les avis", updateFailed: "Mise à jour impossible", deleteFailed: "Suppression impossible", loading: "Chargement…", none: "Aucun avis.", product: "Produit :", approve: "Approuver", reject: "Rejeter", del: "Supprimer" },
  en: { title: "Customer reviews", intro: "Moderate the product reviews submitted on your store. Pending reviews are not publicly visible.", pending: "Pending", approved: "Approved", rejected: "Rejected", all: "All", badgePending: "Pending", badgeApproved: "Approved", badgeRejected: "Rejected", loadFailed: "Could not load reviews", updateFailed: "Could not update", deleteFailed: "Could not delete", loading: "Loading…", none: "No reviews.", product: "Product:", approve: "Approve", reject: "Reject", del: "Delete" },
  de: { title: "Kundenbewertungen", intro: "Moderieren Sie die in Ihrem Shop abgegebenen Produktbewertungen. Ausstehende Bewertungen sind nicht öffentlich sichtbar.", pending: "Ausstehend", approved: "Freigegeben", rejected: "Abgelehnt", all: "Alle", badgePending: "Ausstehend", badgeApproved: "Freigegeben", badgeRejected: "Abgelehnt", loadFailed: "Bewertungen konnten nicht geladen werden", updateFailed: "Aktualisierung nicht möglich", deleteFailed: "Löschen nicht möglich", loading: "Wird geladen…", none: "Keine Bewertungen.", product: "Produkt:", approve: "Freigeben", reject: "Ablehnen", del: "Löschen" },
  es: { title: "Opiniones de clientes", intro: "Modere las opiniones de productos enviadas en su tienda. Las opiniones pendientes no son visibles al público.", pending: "Pendientes", approved: "Aprobadas", rejected: "Rechazadas", all: "Todas", badgePending: "Pendiente", badgeApproved: "Aprobada", badgeRejected: "Rechazada", loadFailed: "No se pudieron cargar las opiniones", updateFailed: "No se pudo actualizar", deleteFailed: "No se pudo eliminar", loading: "Cargando…", none: "No hay opiniones.", product: "Producto:", approve: "Aprobar", reject: "Rechazar", del: "Eliminar" },
  pt: { title: "Avaliações de clientes", intro: "Modere as avaliações de produtos enviadas na sua loja. As avaliações pendentes não ficam visíveis ao público.", pending: "Pendentes", approved: "Aprovadas", rejected: "Rejeitadas", all: "Todas", badgePending: "Pendente", badgeApproved: "Aprovada", badgeRejected: "Rejeitada", loadFailed: "Não foi possível carregar as avaliações", updateFailed: "Não foi possível atualizar", deleteFailed: "Não foi possível excluir", loading: "Carregando…", none: "Nenhuma avaliação.", product: "Produto:", approve: "Aprovar", reject: "Rejeitar", del: "Excluir" },
}

type Review = {
  id: string
  product_id: string
  author_name: string
  rating: number
  title?: string | null
  content: string
  status: "pending" | "approved" | "rejected"
  created_at: string
}

const STATUS_FILTERS = ["pending", "approved", "rejected", "all"] as const

const statusColor = (status: string) =>
  status === "approved" ? "green" : status === "rejected" ? "red" : "orange"

const Reviews = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [reviews, setReviews] = useState<Review[]>([])
  const [status, setStatus] = useState<string>("pending")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = (filter = status) => {
    setLoading(true)
    const qs = filter === "all" ? "" : `?status=${filter}`
    fetch(`/admin/reviews${qs}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error)
        setReviews(data.reviews ?? [])
      })
      .catch(() => setError("loadFailed"))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const setReviewStatus = async (id: string, next: string) => {
    setError(null)
    const res = await fetch(`/admin/reviews/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    })
    if (!res.ok) {
      setError("updateFailed")
      return
    }
    load()
  }

  const removeReview = async (id: string) => {
    setError(null)
    const res = await fetch(`/admin/reviews/${id}`, { method: "DELETE" })
    if (!res.ok) {
      setError("deleteFailed")
      return
    }
    load()
  }

  const switchFilter = (next: string) => {
    setStatus(next)
    load(next)
  }

  return (
    <Container className="p-6" style={{ maxWidth: "900px" }}>
      <Heading level="h1">{t.title}</Heading>
      <Text className="text-ui-fg-subtle mt-2">
        {t.intro}
      </Text>

      <div className="mt-4 flex gap-2">
        {STATUS_FILTERS.map((f) => (
          <Button
            key={f}
            variant={status === f ? "primary" : "secondary"}
            onClick={() => switchFilter(f)}
          >
            {t[f]}
          </Button>
        ))}
      </div>

      {error && (
        <Text className="text-ui-fg-error mt-4">
          {t[error as "loadFailed" | "updateFailed" | "deleteFailed"]}
        </Text>
      )}
      {loading && (
        <Text className="text-ui-fg-subtle mt-4">{t.loading}</Text>
      )}

      {!loading && reviews.length === 0 && (
        <Text className="text-ui-fg-subtle mt-6">{t.none}</Text>
      )}

      <div className="mt-6 space-y-4">
        {reviews.map((review) => (
          <div
            key={review.id}
            className="border border-ui-border-base rounded-lg p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-medium">
                  {review.author_name}
                </span>
                <span className="text-ui-fg-subtle">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </span>
                <Badge color={statusColor(review.status)}>
                  {review.status === "approved"
                    ? t.badgeApproved
                    : review.status === "rejected"
                      ? t.badgeRejected
                      : t.badgePending}
                </Badge>
              </div>
              <span className="text-xs text-ui-fg-subtle">
                {new Date(review.created_at).toLocaleDateString(lang)}
              </span>
            </div>
            {review.title && (
              <Text className="mt-2 font-medium">{review.title}</Text>
            )}
            <Text className="mt-1 text-ui-fg-subtle">{review.content}</Text>
            <Text className="mt-1 text-xs text-ui-fg-subtle">
              {t.product} {review.product_id}
            </Text>
            <div className="mt-3 flex gap-2">
              {review.status !== "approved" && (
                <Button
                  variant="secondary"
                  onClick={() => setReviewStatus(review.id, "approved")}
                >
                  {t.approve}
                </Button>
              )}
              {review.status !== "rejected" && (
                <Button
                  variant="secondary"
                  onClick={() => setReviewStatus(review.id, "rejected")}
                >
                  {t.reject}
                </Button>
              )}
              <Button
                variant="danger"
                onClick={() => removeReview(review.id)}
              >
                {t.del}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Avis clients / Reviews",
  rank: 5,
})

export default Reviews
