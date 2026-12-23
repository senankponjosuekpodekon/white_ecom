import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Input, Text } from "@medusajs/ui"

const Delivery = () => {
  const [fee, setFee] = useState("")
  const [currency, setCurrency] = useState("")
  const [message, setMessage] = useState("")

  useEffect(() => {
    fetch("/admin/delivery")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) return setMessage("Ouvrez cette page avec le compte d'une boutique.")
        setFee(String(d.fee))
        setCurrency(String(d.currency).toUpperCase())
      })
  }, [])

  const save = async () => {
    const res = await fetch("/admin/delivery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fee: Number(fee) }),
    })
    setMessage(res.ok ? "Frais de livraison enregistrés." : "Enregistrement impossible.")
  }

  return (
    <Container>
      <Heading>Livraison</Heading>
      <Text className="mt-2">Montant facturé à vos clients par commande (0 = livraison offerte).</Text>
      <div className="mt-4 flex max-w-xs items-center gap-2">
        <Input type="number" min={0} value={fee} onChange={(e) => setFee(e.target.value)} aria-label="Frais de livraison" />
        <Text>{currency}</Text>
        <Button onClick={save} disabled={fee === "" || !currency}>Enregistrer</Button>
      </div>
      {message && <Text className="mt-3">{message}</Text>}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Livraison" })

export default Delivery
