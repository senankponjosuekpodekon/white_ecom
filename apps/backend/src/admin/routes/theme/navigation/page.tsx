import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button, Input, Label } from "@medusajs/ui"
import { defaultContent } from "../../../../utils/default-content"
import { pick } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"
import { useShopLanguages } from "../../../lib/use-shop-languages"

const TEXT = {
  fr: { loadFailed: "Impossible de charger le contenu", saveFailed: "Enregistrement impossible", loading: "Chargement…", title: "Navigation", intro: "Liens du menu principal de la boutique. Si la liste est vide, le lien Catalogue par défaut est affiché. Panier, compte et connexion restent toujours visibles.", label: "Libellé", link: "Lien", catalog: "Catalogue", add: "Ajouter un lien", saved: "Enregistré.", save: "Enregistrer", content: "Contenu & Pages" },
  en: { loadFailed: "Could not load the content", saveFailed: "Could not save", loading: "Loading…", title: "Navigation", intro: "Links in the store's main menu. If the list is empty, the default Catalog link is shown. Cart, account and sign-in always stay visible.", label: "Label", link: "Link", catalog: "Catalog", add: "Add a link", saved: "Saved.", save: "Save", content: "Content & Pages" },
  de: { loadFailed: "Inhalt konnte nicht geladen werden", saveFailed: "Speichern nicht möglich", loading: "Wird geladen…", title: "Navigation", intro: "Links im Hauptmenü des Shops. Ist die Liste leer, wird der Standardlink „Katalog“ angezeigt. Warenkorb, Konto und Anmeldung bleiben immer sichtbar.", label: "Bezeichnung", link: "Link", catalog: "Katalog", add: "Link hinzufügen", saved: "Gespeichert.", save: "Speichern", content: "Inhalte & Seiten" },
  es: { loadFailed: "No se pudo cargar el contenido", saveFailed: "No se pudo guardar", loading: "Cargando…", title: "Navegación", intro: "Enlaces del menú principal de la tienda. Si la lista está vacía, se muestra el enlace Catálogo por defecto. Carrito, cuenta e inicio de sesión siempre quedan visibles.", label: "Texto", link: "Enlace", catalog: "Catálogo", add: "Añadir un enlace", saved: "Guardado.", save: "Guardar", content: "Contenido y páginas" },
  pt: { loadFailed: "Não foi possível carregar o conteúdo", saveFailed: "Não foi possível salvar", loading: "Carregando…", title: "Navegação", intro: "Links do menu principal da loja. Se a lista estiver vazia, o link padrão Catálogo é exibido. Carrinho, conta e login continuam sempre visíveis.", label: "Rótulo", link: "Link", catalog: "Catálogo", add: "Adicionar um link", saved: "Salvo.", save: "Salvar", content: "Conteúdo e páginas" },
}

type NavItem = { label: string; href: string }

const NavigationSettings = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const navigate = useNavigate()
  const [content, setContent] = useState<Record<string, any>>(defaultContent as Record<string, any>)
  const [locale, setLocale] = useState<string>("fr")
  const shop = useShopLanguages()
  const [items, setItems] = useState<NavItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch("/admin/content")
      .then((res) => res.json())
      .then((data) => {
        const c = data.content ?? defaultContent
        setContent(c)
      })
      .catch(() => setError("loadFailed"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (shop) setLocale(shop.main)
  }, [shop])

  useEffect(() => {
    setItems(content[locale]?.nav?.items ?? [])
  }, [locale, content])

  const updateItem = (index: number, patch: Partial<NavItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    )
  }

  const moveItem = (index: number, dir: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const next = {
        ...content,
        [locale]: {
          ...(content[locale] ?? {}),
          nav: { items: items.filter((i) => i.label && i.href) },
        },
      }
      const res = await fetch("/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: next }),
      })
      if (!res.ok) throw new Error("save failed")
      setContent(next)
      setSaved(true)
    } catch {
      setError("saveFailed")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Container className="p-6" style={{ maxWidth: "700px" }}>
        <Text className="text-ui-fg-subtle">{t.loading}</Text>
      </Container>
    )
  }

  return (
    <Container className="p-6" style={{ maxWidth: "700px" }}>
      <Heading level="h1">{t.title}</Heading>
      <Text className="text-ui-fg-subtle mt-2">
        {t.intro}
      </Text>

      <div className="mt-6 flex gap-2">
        {(shop?.all ?? [locale]).map((l) => (
          <Button
            key={l}
            variant={locale === l ? "primary" : "secondary"}
            onClick={() => setLocale(l)}
          >
            {l.toUpperCase()}
          </Button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {items.map((item, i) => (
          <div
            key={i}
            className="flex items-end gap-2 border border-ui-border-base rounded-lg p-3"
          >
            <div className="flex-1">
              <Label>{t.label}</Label>
              <Input
                value={item.label}
                onChange={(e) => updateItem(i, { label: e.target.value })}
                placeholder={t.catalog}
              />
            </div>
            <div className="flex-1">
              <Label>{t.link}</Label>
              <Input
                value={item.href}
                onChange={(e) => updateItem(i, { href: e.target.value })}
                placeholder="/fr/products"
              />
            </div>
            <div className="flex gap-1">
              <Button variant="secondary" onClick={() => moveItem(i, -1)}>
                ↑
              </Button>
              <Button variant="secondary" onClick={() => moveItem(i, 1)}>
                ↓
              </Button>
              <Button
                variant="danger"
                onClick={() => setItems((prev) => prev.filter((_, x) => x !== i))}
              >
                ×
              </Button>
            </div>
          </div>
        ))}

        <Button
          variant="secondary"
          onClick={() => setItems((prev) => [...prev, { label: "", href: "" }])}
        >
          {t.add}
        </Button>
      </div>

      {error && (
        <Text className="text-ui-fg-error mt-4">
          {t[error as "loadFailed" | "saveFailed"]}
        </Text>
      )}
      {saved && (
        <Text className="text-ui-fg-subtle mt-4">{t.saved}</Text>
      )}

      <div className="mt-6 flex gap-2">
        <Button variant="primary" isLoading={saving} onClick={save}>
          {t.save}
        </Button>
        <Button variant="secondary" onClick={() => navigate("/theme/content")}>
          {t.content}
        </Button>
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Navigation",
  rank: 5,
})

export default NavigationSettings
