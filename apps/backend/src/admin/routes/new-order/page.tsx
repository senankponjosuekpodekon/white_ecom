import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Text, toast } from "@medusajs/ui"
import { useEffect, useRef, useState } from "react"
import { api, money, pick } from "../../lib/i18n"

const TEXT = {
  fr: { title: "Nouvelle commande", intro: "Enregistrez une vente conclue par téléphone, message ou au comptoir.", product: "Choisir un article…", qty: "Quantité", price: "Prix unitaire", add: "Ajouter", remove: "Retirer", first: "Prénom", last: "Nom", phone: "Téléphone", email: "E-mail (facultatif : reçoit la confirmation)", address: "Adresse", city: "Ville", zip: "Code postal", country: "Pays (2 lettres)", cod: "Paiement à la livraison", transfer: "En attente de virement ou mobile money", paid: "Déjà payée", create: "Créer la commande", done: "Commande n° {n} créée.", open: "Voir la commande", missing: "Ajoutez un article, puis le prénom, l'adresse, la ville et le pays.", stock: "Stock insuffisant.", nocountry: "Vous ne livrez pas ce pays.", failed: "La commande n'a pas pu être créée.", empty: "Créez d'abord un produit." },
  en: { title: "New order", intro: "Record a sale made by phone, message or at the counter.", product: "Choose an item…", qty: "Quantity", price: "Unit price", add: "Add", remove: "Remove", first: "First name", last: "Last name", phone: "Phone", email: "Email (optional: receives the confirmation)", address: "Address", city: "City", zip: "Postal code", country: "Country (2 letters)", cod: "Cash on delivery", transfer: "Awaiting transfer or mobile money", paid: "Already paid", create: "Create order", done: "Order #{n} created.", open: "View the order", missing: "Add an item, then first name, address, city and country.", stock: "Not enough stock.", nocountry: "You do not deliver to this country.", failed: "The order could not be created.", empty: "Create a product first." },
  de: { title: "Neue Bestellung", intro: "Erfassen Sie einen Verkauf per Telefon, Nachricht oder vor Ort.", product: "Artikel wählen…", qty: "Menge", price: "Stückpreis", add: "Hinzufügen", remove: "Entfernen", first: "Vorname", last: "Nachname", phone: "Telefon", email: "E-Mail (optional: erhält die Bestätigung)", address: "Adresse", city: "Ort", zip: "Postleitzahl", country: "Land (2 Buchstaben)", cod: "Zahlung bei Lieferung", transfer: "Überweisung oder Mobile Money ausstehend", paid: "Bereits bezahlt", create: "Bestellung anlegen", done: "Bestellung Nr. {n} angelegt.", open: "Bestellung ansehen", missing: "Fügen Sie einen Artikel hinzu, dann Vorname, Adresse, Ort und Land.", stock: "Nicht genügend Bestand.", nocountry: "In dieses Land liefern Sie nicht.", failed: "Die Bestellung konnte nicht angelegt werden.", empty: "Legen Sie zuerst ein Produkt an." },
  es: { title: "Nuevo pedido", intro: "Registre una venta hecha por teléfono, mensaje o en mostrador.", product: "Elegir un artículo…", qty: "Cantidad", price: "Precio unitario", add: "Añadir", remove: "Quitar", first: "Nombre", last: "Apellido", phone: "Teléfono", email: "Correo (opcional: recibe la confirmación)", address: "Dirección", city: "Ciudad", zip: "Código postal", country: "País (2 letras)", cod: "Pago contra entrega", transfer: "Pendiente de transferencia o mobile money", paid: "Ya pagado", create: "Crear pedido", done: "Pedido n.º {n} creado.", open: "Ver el pedido", missing: "Añada un artículo y luego nombre, dirección, ciudad y país.", stock: "No hay existencias suficientes.", nocountry: "No realiza envíos a este país.", failed: "No se pudo crear el pedido.", empty: "Cree primero un producto." },
  pt: { title: "Novo pedido", intro: "Registre uma venda feita por telefone, mensagem ou no balcão.", product: "Escolher um item…", qty: "Quantidade", price: "Preço unitário", add: "Adicionar", remove: "Retirar", first: "Nome", last: "Sobrenome", phone: "Telefone", email: "E-mail (opcional: recebe a confirmação)", address: "Endereço", city: "Cidade", zip: "Código postal", country: "País (2 letras)", cod: "Pagamento na entrega", transfer: "Aguardando transferência ou mobile money", paid: "Já pago", create: "Criar pedido", done: "Pedido n.º {n} criado.", open: "Ver o pedido", missing: "Adicione um item, depois nome, endereço, cidade e país.", stock: "Estoque insuficiente.", nocountry: "Você não entrega neste país.", failed: "Não foi possível criar o pedido.", empty: "Crie primeiro um produto." },
}

type Variant = { id: string; title: string; prices: { currency_code: string; amount: number; min_quantity: number | null }[] }
type Product = { id: string; title: string; variants: Variant[] }
type Data = { lang: string; currency: string; currencies: string[]; country: string; products: Product[] }
type Line = { variant_id: string; label: string; quantity: number; unit_price: string }

const empty = { first_name: "", last_name: "", phone: "", email: "", address_1: "", city: "", postal_code: "" }

const NewOrderPage = () => {
  const [data, setData] = useState<Data | null>(null)
  const [currency, setCurrency] = useState("")
  const [lines, setLines] = useState<Line[]>([])
  const [buyer, setBuyer] = useState(empty)
  const [country, setCountry] = useState("")
  const [payment, setPayment] = useState<"cod" | "transfer" | "paid">("cod")
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState<{ id: string; display_id?: number } | null>(null)
  const operation = useRef("")

  useEffect(() => {
    api("/admin/shop-orders").then((res) => {
      if (!res.ok) return
      setData(res.data)
      setCurrency(res.data.currency)
      setCountry(res.data.country)
    })
  }, [])

  if (!data) return <Container />
  const t = pick(TEXT, data.lang)

  const variants = data.products.flatMap((p) =>
    p.variants.map((v) => ({
      ...v,
      label: p.variants.length > 1 ? `${p.title} (${v.title})` : p.title,
    }))
  )
  const listed = (variant: Variant) =>
    variant.prices.find((p) => p.currency_code === currency && !p.min_quantity)?.amount

  const add = (id: string) => {
    const variant = variants.find((v) => v.id === id)
    if (!variant || lines.some((l) => l.variant_id === id)) return
    setLines([...lines, { variant_id: id, label: variant.label, quantity: 1, unit_price: String(listed(variant) ?? "") }])
  }
  const change = (id: string, patch: Partial<Line>) =>
    setLines(lines.map((l) => (l.variant_id === id ? { ...l, ...patch } : l)))

  const total = lines.reduce((sum, l) => sum + l.quantity * Number(l.unit_price || 0), 0)

  const submit = async () => {
    if (!lines.length || !buyer.first_name || !buyer.address_1 || !buyer.city || country.length !== 2) {
      return toast.error(t.missing)
    }
    setBusy(true)
    if (!operation.current) {
      operation.current = globalThis.crypto?.randomUUID?.() ?? `manual-${Date.now()}-${Math.random()}`
    }
    const res = await api("/admin/shop-orders", {
      ...buyer,
      country_code: country,
      currency,
      payment,
      operation_id: operation.current,
      items: lines.map((l) => {
        const variant = variants.find((v) => v.id === l.variant_id)!
        const price = Number(l.unit_price)
        return {
          variant_id: l.variant_id,
          quantity: l.quantity,
          // The price shown to the merchant is the price agreed with the buyer.
          ...(l.unit_price !== "" ? { unit_price: price } : {}),
        }
      }),
    })
    setBusy(false)
    if (!res.ok) {
      const error = res.data.error
      return toast.error(error === "stock" ? t.stock : error === "country" ? t.nocountry : t.failed)
    }
    setCreated(res.data.order)
    operation.current = ""
    setLines([])
    setBuyer(empty)
  }

  const field = (key: keyof typeof empty, label: string) => (
    <Input aria-label={label} placeholder={label} value={buyer[key]} onChange={(e) => setBuyer({ ...buyer, [key]: e.target.value })} />
  )

  return (
    <Container className="flex max-w-2xl flex-col gap-4">
      <Heading level="h1">{t.title}</Heading>
      <Text>{t.intro}</Text>
      {created && (
        <Text weight="plus">
          {t.done.replace("{n}", String(created.display_id ?? ""))}{" "}
          <a className="underline" href={`/app/orders/${created.id}`}>{t.open}</a>
        </Text>
      )}
      {!variants.length && <Text>{t.empty}</Text>}
      <div className="flex flex-wrap gap-2">
        <select aria-label={t.product} className="flex-1 rounded border px-2 py-1" value="" onChange={(e) => add(e.target.value)}>
          <option value="">{t.product}</option>
          {variants.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
        {data.currencies.length > 1 && (
          <select aria-label="currency" className="rounded border px-2 py-1" value={currency} onChange={(e) => { setCurrency(e.target.value); setLines([]) }}>
            {data.currencies.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}
          </select>
        )}
      </div>
      {lines.map((l) => (
        <div key={l.variant_id} className="flex flex-wrap items-center gap-2 border-t pt-3">
          <Text className="flex-1" weight="plus">{l.label}</Text>
          <Input aria-label={t.qty} type="number" min={1} className="w-20" value={l.quantity} onChange={(e) => change(l.variant_id, { quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)) })} />
          <Input aria-label={t.price} type="number" min={0} className="w-28" value={l.unit_price} onChange={(e) => change(l.variant_id, { unit_price: e.target.value })} />
          <Button size="small" variant="secondary" onClick={() => setLines(lines.filter((x) => x.variant_id !== l.variant_id))}>{t.remove}</Button>
        </div>
      ))}
      {!!lines.length && <Text weight="plus">{money(total, currency, data.lang)}</Text>}
      <div className="grid grid-cols-2 gap-2 border-t pt-3">
        {field("first_name", t.first)}
        {field("last_name", t.last)}
        {field("phone", t.phone)}
        {field("email", t.email)}
        {field("address_1", t.address)}
        {field("city", t.city)}
        {field("postal_code", t.zip)}
        <Input aria-label={t.country} placeholder={t.country} maxLength={2} value={country} onChange={(e) => setCountry(e.target.value.toUpperCase())} />
      </div>
      <select aria-label="payment" className="rounded border px-2 py-1" value={payment} onChange={(e) => setPayment(e.target.value as typeof payment)}>
        <option value="cod">{t.cod}</option>
        <option value="transfer">{t.transfer}</option>
        <option value="paid">{t.paid}</option>
      </select>
      <Button isLoading={busy} onClick={submit}>{t.create}</Button>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Créer / New order",
  nested: "/orders",
  rank: 1,
})

export default NewOrderPage
