import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Text, Textarea, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Item = { id: string; title: string; description: string; missing: string[] }
type Draft = { title: string; description: string }

const TranslationsPage = () => {
  const [items, setItems] = useState<Item[]>([])
  const [assistant, setAssistant] = useState(false)
  const [message, setMessage] = useState("")
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})

  const load = async () => {
    const res = await fetch("/admin/translations", { credentials: "include" })
    const data = await res.json()
    if (!res.ok) return setMessage(data.error ?? "Indisponible")
    setItems(data.products)
    setAssistant(data.assistant)
    setMessage(data.products.length ? "" : "Aucune traduction manquante.")
  }

  useEffect(() => {
    load()
  }, [])

  const send = async (body: Record<string, unknown>) => {
    const res = await fetch("/admin/translations", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) toast.error(data.error ?? "Refusé")
    return res.ok ? data : null
  }

  const edit = (key: string, patch: Partial<Draft>) =>
    setDrafts((all) => ({
      ...all,
      [key]: { ...(all[key] ?? { title: "", description: "" }), ...patch },
    }))

  return (
    <Container className="flex max-w-2xl flex-col gap-6">
      <Heading level="h1">Traductions des produits</Heading>
      <Text>Rien n'est publié avant votre confirmation. Relisez chaque proposition.</Text>
      {message && <Text>{message}</Text>}
      {items.flatMap((item) =>
        item.missing.map((language) => {
          const key = `${item.id}:${language}`
          const draft = drafts[key]
          const target = { productId: item.id, language }
          return (
            <div key={key} className="flex flex-col gap-2 border-t pt-4">
              <Text weight="plus">
                {item.title} → {language.toUpperCase()}
              </Text>
              <Text size="small">{item.description}</Text>
              <Input
                aria-label="Titre traduit"
                placeholder="Titre"
                value={draft?.title ?? ""}
                onChange={(e) => edit(key, { title: e.target.value })}
              />
              <Textarea
                aria-label="Description traduite"
                placeholder="Description"
                value={draft?.description ?? ""}
                onChange={(e) => edit(key, { description: e.target.value })}
              />
              <div className="flex gap-2">
                {assistant && (
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      const data = await send({ action: "propose", ...target })
                      if (data) edit(key, data.proposal)
                    }}
                  >
                    Proposer
                  </Button>
                )}
                <Button
                  disabled={!draft?.title}
                  onClick={async () => {
                    if (await send({ action: "save", ...target, ...draft })) {
                      toast.success("Publié")
                      load()
                    }
                  }}
                >
                  Confirmer
                </Button>
              </div>
            </div>
          )
        })
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Traductions" })

export default TranslationsPage
