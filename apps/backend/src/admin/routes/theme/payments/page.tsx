import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Text, Button } from "@medusajs/ui"
import { pick } from "../../../lib/i18n"
import { useStoreLang } from "../../../lib/use-store-lang"

const TEXT = {
  fr: { loadFailed: "Impossible de charger la configuration des paiements", regionError: "Erreur région", title: "Paiements", intro: "Configurez Stripe et les moyens de paiement actifs par région.", stripe: "Statut Stripe", apiKey: "Clé API :", configured: "configurée", placeholder: "factice (test)", notConfigured: "non configurée", webhookOn: "configuré", webhookOff: "non configuré", loading: "Chargement…", byRegion: "Moyens de paiement par région", noRegion: "Aucune région.", noProvider: "Aucun moyen de paiement disponible.", region: "Région", currency: "Devise", manual: "Paiement manuel", save: "Sauvegarder", saved: "Sauvegardé !" },
  en: { loadFailed: "Could not load the payment settings", regionError: "Error for region", title: "Payments", intro: "Set up Stripe and the payment providers enabled for each region.", stripe: "Stripe status", apiKey: "API key:", configured: "configured", placeholder: "placeholder (test)", notConfigured: "not configured", webhookOn: "configured", webhookOff: "not configured", loading: "Loading…", byRegion: "Providers by region", noRegion: "No regions.", noProvider: "No provider available.", region: "Region", currency: "Currency", manual: "Manual payment", save: "Save", saved: "Saved!" },
  de: { loadFailed: "Zahlungseinstellungen konnten nicht geladen werden", regionError: "Fehler bei Region", title: "Zahlungen", intro: "Richten Sie Stripe und die je Region aktiven Zahlungsanbieter ein.", stripe: "Stripe-Status", apiKey: "API-Schlüssel:", configured: "konfiguriert", placeholder: "Platzhalter (Test)", notConfigured: "nicht konfiguriert", webhookOn: "konfiguriert", webhookOff: "nicht konfiguriert", loading: "Wird geladen…", byRegion: "Anbieter je Region", noRegion: "Keine Region.", noProvider: "Kein Anbieter verfügbar.", region: "Region", currency: "Währung", manual: "Manuelle Zahlung", save: "Speichern", saved: "Gespeichert!" },
  es: { loadFailed: "No se pudo cargar la configuración de pagos", regionError: "Error en la región", title: "Pagos", intro: "Configure Stripe y los proveedores activos por región.", stripe: "Estado de Stripe", apiKey: "Clave API:", configured: "configurada", placeholder: "de ejemplo (prueba)", notConfigured: "no configurada", webhookOn: "configurado", webhookOff: "no configurado", loading: "Cargando…", byRegion: "Proveedores por región", noRegion: "No hay regiones.", noProvider: "No hay proveedores disponibles.", region: "Región", currency: "Moneda", manual: "Pago manual", save: "Guardar", saved: "¡Guardado!" },
  pt: { loadFailed: "Não foi possível carregar as configurações de pagamento", regionError: "Erro na região", title: "Pagamentos", intro: "Configure o Stripe e os provedores ativos por região.", stripe: "Status do Stripe", apiKey: "Chave de API:", configured: "configurada", placeholder: "de exemplo (teste)", notConfigured: "não configurada", webhookOn: "configurado", webhookOff: "não configurado", loading: "Carregando…", byRegion: "Provedores por região", noRegion: "Nenhuma região.", noProvider: "Nenhum provedor disponível.", region: "Região", currency: "Moeda", manual: "Pagamento manual", save: "Salvar", saved: "Salvo!" },
}

type Region = {
  id: string
  name: string
  currency_code: string
  payment_providers?: Array<{ id: string }>
}

type Provider = {
  id: string
  label: string
}

type PaymentConfig = {
  stripe: {
    configured: boolean
    webhookConfigured: boolean
    hasPlaceholder: boolean
  }
  providers?: Provider[]
}

const Payments = () => {
  const lang = useStoreLang()
  const t = pick(TEXT, lang)
  const [regions, setRegions] = useState<Region[]>([])
  const [providers, setProviders] = useState<Provider[]>([])
  const [stripe, setStripe] = useState<PaymentConfig["stripe"] | null>(null)
  const [selected, setSelected] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // These settings belong to the platform: a store has its own payment page.
  useEffect(() => {
    fetch("/admin/shop-payments").then((res) => {
      if (res.ok) window.location.replace("/app/shop-payments")
    })
  }, [])

  useEffect(() => {
    Promise.all([
      fetch("/admin/regions?fields=id,name,currency_code,payment_providers.id"),
      fetch("/admin/payment-config"),
    ])
      .then(async ([r, c]) => {
        if (!r.ok || !c.ok) {
          throw new Error("loadFailed")
        }
        const regionsData = await r.json()
        const config: PaymentConfig = await c.json()
        const regions = regionsData.regions ?? []
        setRegions(regions)
        setProviders(config.providers ?? [])
        setStripe(config.stripe ?? null)
        const sel: Record<string, string[]> = {}
        for (const region of regions) {
          sel[region.id] = (region.payment_providers ?? []).map((p: { id: string }) => p.id)
        }
        setSelected(sel)
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false))
  }, [])

  const toggle = (regionId: string, providerId: string) => {
    setSelected((prev) => {
      const current = prev[regionId] ?? []
      const next = current.includes(providerId)
        ? current.filter((p) => p !== providerId)
        : [...current, providerId]
      return { ...prev, [regionId]: next }
    })
  }

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      for (const region of regions) {
        const res = await fetch(`/admin/regions/${region.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payment_providers: selected[region.id] ?? [] }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.message ?? `${t.regionError} ${region.name}`)
        }
      }
      setSaved(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container className="p-6" style={{ maxWidth: "900px" }}>
      <Heading level="h1">{t.title}</Heading>
      <Text className="text-ui-fg-subtle mt-1 mb-6">
        {t.intro}
      </Text>

      <Container className="p-4 bg-white border border-gray-200 rounded-lg mb-4">
        <Heading level="h2" className="text-base mb-2">
          {t.stripe}
        </Heading>
        {stripe ? (
          <div className="space-y-1">
            <Text className="text-sm">
              {t.apiKey} {" "}
              {stripe.configured
                ? t.configured
                : stripe.hasPlaceholder
                ? t.placeholder
                : t.notConfigured}
            </Text>
            <Text className="text-sm">
              Webhook : {stripe.webhookConfigured ? t.webhookOn : t.webhookOff}
            </Text>
          </div>
        ) : (
          <Text>{t.loading}</Text>
        )}
      </Container>

      <Container className="p-4 bg-white border border-gray-200 rounded-lg mb-4">
        <Heading level="h2" className="text-base mb-4">
          {t.byRegion}
        </Heading>
        {loading ? (
          <Text>{t.loading}</Text>
        ) : regions.length === 0 ? (
          <Text>{t.noRegion}</Text>
        ) : providers.length === 0 ? (
          <Text>{t.noProvider}</Text>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2 pr-4 font-medium text-sm">{t.region}</th>
                <th className="py-2 pr-4 font-medium text-sm">{t.currency}</th>
                {providers.map((p) => (
                  <th key={p.id} className="py-2 pr-4 font-medium text-sm">
                    {p.id === "pp_system_default" ? t.manual : p.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {regions.map((region) => (
                <tr key={region.id} className="border-b border-gray-200 last:border-0">
                  <td className="py-2 pr-4 text-sm">{region.name}</td>
                  <td className="py-2 pr-4 text-sm">{region.currency_code.toUpperCase()}</td>
                  {providers.map((p) => (
                    <td key={p.id} className="py-2 pr-4">
                      <input
                        type="checkbox"
                        checked={(selected[region.id] ?? []).includes(p.id)}
                        onChange={() => toggle(region.id, p.id)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Container>

      <div className="flex items-center gap-4">
        <Button
          variant="primary"
          isLoading={saving}
          disabled={loading}
          onClick={handleSave}
        >
          {t.save}
        </Button>
        {saved && <Text className="text-emerald-600">{t.saved}</Text>}
        {error && <Text className="text-red-600">{error === "loadFailed" ? t.loadFailed : error}</Text>}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Stripe (plateforme / platform)",
  rank: 7,
})

export default Payments
