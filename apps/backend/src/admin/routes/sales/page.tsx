import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { api, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Soldes et prix de groupe", intro: "Une solde baisse les prix pendant la période choisie et affiche l'ancien prix barré. Si vous changez ensuite un prix normal, recréez la solde.", name: "Nom (ex. Soldes d'été)", percent: "Réduction (%)", from: "Début (facultatif)", to: "Fin (facultatif)", who: "Pour qui", everyone: "Tous les visiteurs", products: "Articles concernés (aucun coché = tous)", add: "Créer la solde", del: "Supprimer", none: "Aucune solde.", items: "{n} article(s)", planned: "à venir", over: "terminée", live: "en cours", groups: "Groupes de clients", groupsIntro: "Les membres voient leur prix dans le panier, une fois connectés à leur compte sur votre boutique.", group: "Nom du groupe (ex. Fidèles)", addGroup: "Créer le groupe", email: "E-mail d'un client inscrit", addMember: "Ajouter", remove: "Retirer", noAccount: "Cette adresse n'a pas de compte sur votre boutique.", taken: "Ce groupe existe déjà.", noProducts: "Aucun article ne peut être soldé.", failed: "Vérifiez les champs et les dates." },
  en: { title: "Sales and group prices", intro: "A sale lowers prices for the chosen period and shows the old price struck through. If you later change a normal price, create the sale again.", name: "Name (e.g. Summer sale)", percent: "Reduction (%)", from: "Starts (optional)", to: "Ends (optional)", who: "For whom", everyone: "All visitors", products: "Items (none ticked = all)", add: "Create sale", del: "Delete", none: "No sales yet.", items: "{n} item(s)", planned: "upcoming", over: "ended", live: "running", groups: "Customer groups", groupsIntro: "Members see their price in the basket once signed in to their account on your store.", group: "Group name (e.g. Regulars)", addGroup: "Create group", email: "Email of a registered customer", addMember: "Add", remove: "Remove", noAccount: "This address has no account on your store.", taken: "This group already exists.", noProducts: "No item can be put on sale.", failed: "Check the fields and dates." },
  de: { title: "Sales und Gruppenpreise", intro: "Ein Sale senkt die Preise im gewählten Zeitraum und zeigt den alten Preis durchgestrichen. Ändern Sie später einen Normalpreis, legen Sie den Sale neu an.", name: "Name (z. B. Sommersale)", percent: "Rabatt (%)", from: "Beginn (optional)", to: "Ende (optional)", who: "Für wen", everyone: "Alle Besucher", products: "Artikel (keine Auswahl = alle)", add: "Sale anlegen", del: "Löschen", none: "Noch keine Sales.", items: "{n} Artikel", planned: "geplant", over: "beendet", live: "läuft", groups: "Kundengruppen", groupsIntro: "Mitglieder sehen ihren Preis im Warenkorb, sobald sie in Ihrem Shop angemeldet sind.", group: "Gruppenname (z. B. Stammkunden)", addGroup: "Gruppe anlegen", email: "E-Mail eines registrierten Kunden", addMember: "Hinzufügen", remove: "Entfernen", noAccount: "Zu dieser Adresse gibt es kein Konto in Ihrem Shop.", taken: "Diese Gruppe gibt es bereits.", noProducts: "Kein Artikel kann reduziert werden.", failed: "Prüfen Sie Felder und Daten." },
  es: { title: "Rebajas y precios de grupo", intro: "Una rebaja baja los precios durante el periodo elegido y muestra el precio anterior tachado. Si luego cambia un precio normal, vuelva a crear la rebaja.", name: "Nombre (ej. Rebajas de verano)", percent: "Descuento (%)", from: "Inicio (opcional)", to: "Fin (opcional)", who: "Para quién", everyone: "Todos los visitantes", products: "Artículos (ninguno marcado = todos)", add: "Crear rebaja", del: "Eliminar", none: "Aún no hay rebajas.", items: "{n} artículo(s)", planned: "próxima", over: "terminada", live: "activa", groups: "Grupos de clientes", groupsIntro: "Los miembros ven su precio en el carrito al iniciar sesión en su tienda.", group: "Nombre del grupo (ej. Habituales)", addGroup: "Crear grupo", email: "Correo de un cliente registrado", addMember: "Añadir", remove: "Quitar", noAccount: "Esta dirección no tiene cuenta en su tienda.", taken: "Este grupo ya existe.", noProducts: "Ningún artículo puede rebajarse.", failed: "Revise los campos y las fechas." },
  pt: { title: "Saldos e preços de grupo", intro: "Um saldo baixa os preços no período escolhido e mostra o preço antigo riscado. Se depois alterar um preço normal, crie o saldo novamente.", name: "Nome (ex. Saldos de verão)", percent: "Desconto (%)", from: "Início (opcional)", to: "Fim (opcional)", who: "Para quem", everyone: "Todos os visitantes", products: "Artigos (nenhum marcado = todos)", add: "Criar saldo", del: "Excluir", none: "Ainda não há saldos.", items: "{n} artigo(s)", planned: "em breve", over: "terminado", live: "em curso", groups: "Grupos de clientes", groupsIntro: "Os membros veem o seu preço no carrinho depois de iniciarem sessão na sua loja.", group: "Nome do grupo (ex. Habituais)", addGroup: "Criar grupo", email: "E-mail de um cliente registado", addMember: "Adicionar", remove: "Retirar", noAccount: "Este endereço não tem conta na sua loja.", taken: "Este grupo já existe.", noProducts: "Nenhum artigo pode entrar em saldo.", failed: "Verifique os campos e as datas." },
}

type Sale = { id: string; title: string; percent: number; starts_at: string | null; ends_at: string | null; group_id: string | null; products: number }
type Group = { id: string; name: string; members: { id: string; email: string }[] }
type Data = { lang: string; sales: Sale[]; groups: Group[]; products: { id: string; title: string; shared: boolean }[] }

const empty = { title: "", percent: "", from: "", to: "", group: "" }

const SalesPage = () => {
  const [data, setData] = useState<Data | null>(null)
  const [form, setForm] = useState(empty)
  const [chosen, setChosen] = useState<string[]>([])
  const [groupName, setGroupName] = useState("")
  const [emails, setEmails] = useState<Record<string, string>>({})

  const load = async () => {
    const res = await api("/admin/shop-prices")
    if (res.ok) setData(res.data)
  }

  useEffect(() => {
    load()
  }, [])

  if (!data) return <Container />
  const t = pick(TEXT, data.lang)
  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const send = async (body: Record<string, unknown>) => {
    const res = await api("/admin/shop-prices", body)
    if (!res.ok) {
      const error = res.data.error
      toast.error(error === "no-account" ? t.noAccount : error === "taken" ? t.taken : error === "products" ? t.noProducts : t.failed)
      return false
    }
    await load()
    return true
  }

  const createSale = async () => {
    const ok = await send({
      action: "create_sale",
      title: form.title,
      percent: Number(form.percent),
      product_ids: chosen,
      ...(form.group ? { group_id: form.group } : {}),
      ...(form.from ? { starts_at: new Date(`${form.from}T00:00:00`).toISOString() } : {}),
      ...(form.to ? { ends_at: new Date(`${form.to}T23:59:59`).toISOString() } : {}),
    })
    if (ok) {
      setForm(empty)
      setChosen([])
    }
  }

  const state = (s: Sale) =>
    s.ends_at && new Date(s.ends_at) < new Date() ? t.over : s.starts_at && new Date(s.starts_at) > new Date() ? t.planned : t.live
  const date = (value: string | null) => (value ? new Date(value).toLocaleDateString(data.lang) : "…")
  const groupOf = (id: string | null) => data.groups.find((g) => g.id === id)?.name ?? t.everyone

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      <Text>{t.intro}</Text>
      <Input aria-label={t.name} placeholder={t.name} value={form.title} onChange={set("title")} />
      <Input aria-label={t.percent} type="number" placeholder={t.percent} value={form.percent} onChange={set("percent")} />
      <div className="flex flex-wrap gap-2">
        <label className="flex flex-col text-sm">{t.from}<Input type="date" value={form.from} onChange={set("from")} /></label>
        <label className="flex flex-col text-sm">{t.to}<Input type="date" value={form.to} onChange={set("to")} /></label>
        <label className="flex flex-col text-sm">
          {t.who}
          <select className="rounded border px-2 py-1" value={form.group} onChange={set("group")}>
            <option value="">{t.everyone}</option>
            {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </label>
      </div>
      <Text weight="plus">{t.products}</Text>
      <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
        {data.products.filter((p) => !p.shared).map((p) => (
          <label key={p.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={chosen.includes(p.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, p.id] : chosen.filter((id) => id !== p.id))} />
            {p.title}
          </label>
        ))}
      </div>
      <Button onClick={createSale}>{t.add}</Button>
      {!data.sales.length && <Text>{t.none}</Text>}
      {data.sales.map((s) => (
        <div key={s.id} className="flex items-center justify-between gap-3 border-t pt-3">
          <div>
            <Text weight="plus">{s.title} · -{s.percent} % · {state(s)}</Text>
            <Text size="small">{date(s.starts_at)} → {date(s.ends_at)} · {t.items.replace("{n}", String(s.products))} · {groupOf(s.group_id)}</Text>
          </div>
          <Button size="small" variant="danger" onClick={() => send({ action: "delete_sale", id: s.id })}>{t.del}</Button>
        </div>
      ))}

      <Heading level="h2" className="border-t pt-4">{t.groups}</Heading>
      <Text>{t.groupsIntro}</Text>
      <div className="flex gap-2">
        <Input aria-label={t.group} placeholder={t.group} value={groupName} onChange={(e) => setGroupName(e.target.value)} />
        <Button variant="secondary" onClick={async () => (await send({ action: "create_group", name: groupName })) && setGroupName("")}>{t.addGroup}</Button>
      </div>
      {data.groups.map((g) => (
        <div key={g.id} className="flex flex-col gap-2 border-t pt-3">
          <div className="flex items-center justify-between">
            <Text weight="plus">{g.name}</Text>
            <Button size="small" variant="danger" onClick={() => send({ action: "delete_group", id: g.id })}>{t.del}</Button>
          </div>
          {g.members.map((m) => (
            <div key={m.id} className="flex items-center justify-between">
              <Text size="small">{m.email}</Text>
              <Button size="small" variant="transparent" onClick={() => send({ action: "remove_member", group_id: g.id, customer_id: m.id })}>{t.remove}</Button>
            </div>
          ))}
          <div className="flex gap-2">
            <Input aria-label={t.email} type="email" placeholder={t.email} value={emails[g.id] ?? ""} onChange={(e) => setEmails({ ...emails, [g.id]: e.target.value })} />
            <Button size="small" variant="secondary" onClick={async () => (await send({ action: "add_member", group_id: g.id, email: emails[g.id] })) && setEmails({ ...emails, [g.id]: "" })}>{t.addMember}</Button>
          </div>
        </div>
      ))}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Soldes / Sales",
  nested: "/products",
  rank: 3,
})

export default SalesPage
