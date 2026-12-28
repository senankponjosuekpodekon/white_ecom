import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Text, Textarea, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { pick } from "../../lib/i18n"
import { useStoreLang } from "../../lib/use-store-lang"

const TEXT = {
  fr: { noAssistant: "Aucun assistant configuré : saisissez la traduction.", wait: "Patientez quelques secondes.", unavailableProposal: "Proposition indisponible, réessayez.", title: "Traductions des produits", intro: "Rien n'est publié avant votre confirmation. Relisez chaque proposition.", unavailable: "Indisponible", none: "Aucune traduction manquante.", refused: "Refusé", titleLabel: "Titre traduit", titlePlaceholder: "Titre", descriptionLabel: "Description traduite", description: "Description", propose: "Proposer", confirm: "Confirmer", published: "Publié" },
  en: { noAssistant: "No assistant configured: type the translation.", wait: "Please wait a few seconds.", unavailableProposal: "Suggestion unavailable, please try again.", title: "Product translations", intro: "Nothing is published until you confirm. Read each suggestion.", unavailable: "Unavailable", none: "No missing translations.", refused: "Refused", titleLabel: "Translated title", titlePlaceholder: "Title", descriptionLabel: "Translated description", description: "Description", propose: "Suggest", confirm: "Confirm", published: "Published" },
  de: { noAssistant: "Kein Assistent eingerichtet: Geben Sie die Übersetzung ein.", wait: "Bitte warten Sie einige Sekunden.", unavailableProposal: "Vorschlag nicht verfügbar, bitte erneut versuchen.", title: "Produktübersetzungen", intro: "Nichts wird ohne Ihre Bestätigung veröffentlicht. Lesen Sie jeden Vorschlag.", unavailable: "Nicht verfügbar", none: "Keine fehlenden Übersetzungen.", refused: "Abgelehnt", titleLabel: "Übersetzter Titel", titlePlaceholder: "Titel", descriptionLabel: "Übersetzte Beschreibung", description: "Beschreibung", propose: "Vorschlagen", confirm: "Bestätigen", published: "Veröffentlicht" },
  es: { noAssistant: "No hay asistente configurado: escriba la traducción.", wait: "Espere unos segundos.", unavailableProposal: "Propuesta no disponible, inténtelo de nuevo.", title: "Traducciones de productos", intro: "No se publica nada sin su confirmación. Revise cada propuesta.", unavailable: "No disponible", none: "No faltan traducciones.", refused: "Rechazado", titleLabel: "Título traducido", titlePlaceholder: "Título", descriptionLabel: "Descripción traducida", description: "Descripción", propose: "Proponer", confirm: "Confirmar", published: "Publicado" },
  pt: { noAssistant: "Nenhum assistente configurado: digite a tradução.", wait: "Aguarde alguns segundos.", unavailableProposal: "Sugestão indisponível, tente novamente.", title: "Traduções de produtos", intro: "Nada é publicado sem a sua confirmação. Revise cada sugestão.", unavailable: "Indisponível", none: "Nenhuma tradução pendente.", refused: "Recusado", titleLabel: "Título traduzido", titlePlaceholder: "Título", descriptionLabel: "Descrição traduzida", description: "Descrição", propose: "Sugerir", confirm: "Confirmar", published: "Publicado" },
}

type Item = { id: string; title: string; description: string; missing: string[] }
type Draft = { title: string; description: string }

const TranslationsPage = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [items, setItems] = useState<Item[]>([])
  const [assistant, setAssistant] = useState(false)
  const [message, setMessage] = useState("")
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})

  const load = async () => {
    const res = await fetch("/admin/translations", { credentials: "include" })
    const data = await res.json()
    if (!res.ok) return setMessage(data.error ?? "unavailable")
    setItems(data.products)
    setAssistant(data.assistant)
    setMessage(data.products.length ? "" : "none")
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
    if (!res.ok) toast.error((data.code && t[data.code as "wait"]) || t.refused)
    return res.ok ? data : null
  }

  const edit = (key: string, patch: Partial<Draft>) =>
    setDrafts((all) => ({
      ...all,
      [key]: { ...(all[key] ?? { title: "", description: "" }), ...patch },
    }))

  return (
    <Container className="flex max-w-2xl flex-col gap-6">
      <Heading level="h1">{t.title}</Heading>
      <Text>{t.intro}</Text>
      {message && <Text>{message === "unavailable" ? t.unavailable : message === "none" ? t.none : message}</Text>}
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
                aria-label={t.titleLabel}
                placeholder={t.titlePlaceholder}
                value={draft?.title ?? ""}
                onChange={(e) => edit(key, { title: e.target.value })}
              />
              <Textarea
                aria-label={t.descriptionLabel}
                placeholder={t.description}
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
                    {t.propose}
                  </Button>
                )}
                <Button
                  disabled={!draft?.title}
                  onClick={async () => {
                    if (await send({ action: "save", ...target, ...draft })) {
                      toast.success(t.published)
                      load()
                    }
                  }}
                >
                  {t.confirm}
                </Button>
              </div>
            </div>
          )
        })
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Traductions / Translations" })

export default TranslationsPage
