import { useEffect, useState } from "react"
import { defineRouteConfig } from "@medusajs/admin-sdk"

type ClientRow = {
  config?: {
    delivery?: { paidAt?: string; refundedAt?: string; paymentMethod?: string }
  } | null
  id: string
  slug: string
  name: string
  contact_email?: string | null
  status: string
  domains?: string[] | null
  publishable_key?: string | null
  storefront_url?: string | null
  error?: string | null
  created_at?: string
}

const statusColors: Record<string, string> = {
  pending: "#b45309",
  provisioning: "#1d4ed8",
  active: "#15803d",
  suspended: "#6b7280",
  rejected: "#6b7280",
  failed: "#b91c1c",
}

const statusLabel: Record<string, string> = {
  pending: "En attente",
  provisioning: "Provisioning…",
  active: "Actif",
  suspended: "Suspendu",
  rejected: "Rejeté",
  failed: "Échec",
}

const btn = (primary = false): React.CSSProperties => ({
  padding: "0.25rem 0.75rem",
  fontSize: "13px",
  background: primary ? "#111827" : "white",
  color: primary ? "white" : "#111827",
  border: primary ? "none" : "1px solid #d1d5db",
  borderRadius: "6px",
  cursor: "pointer",
})

const input: React.CSSProperties = {
  width: "100%",
  padding: "0.5rem",
  fontSize: "14px",
  border: "1px solid #e5e7eb",
  borderRadius: "6px",
}

type Option = { id: string; label: string }

type ClientManagerProps = {
  client: ClientRow
  collections: Option[]
  categories: Option[]
  onDone: (message: string) => void
  onError: (message: string) => void
}

const ClientManager = ({
  client,
  collections,
  categories,
  onDone,
  onError,
}: ClientManagerProps) => {
  const [email, setEmail] = useState(client.contact_email ?? "")
  const [password, setPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [productSource, setProductSource] = useState("collection")
  const [sourceId, setSourceId] = useState("")
  const [mode, setMode] = useState<"link" | "clone">("clone")
  const [domain, setDomain] = useState("")
  const [busy, setBusy] = useState(false)

  const post = async (
    path: string,
    method: string,
    body: Record<string, unknown>,
    done: (data: Record<string, unknown>) => string
  ) => {
    setBusy(true)
    onError("")
    try {
      const res = await fetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? "Action impossible")
      }
      onDone(done(data))
    } catch (err) {
      onError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const createMember = () =>
    post(
      `/admin/clients/${client.id}/members`,
      "POST",
      {
        email: email.trim(),
        password,
        first_name: firstName.trim() || undefined,
        last_name: lastName.trim() || undefined,
      },
      () => `Compte merchant créé : ${email.trim()} (connexion sur /app, accès limité à ${client.slug}).`
    )

  const addProducts = () =>
    post(
      `/admin/clients/${client.id}/products`,
      "POST",
      {
        [productSource === "collection" ? "collection_id" : "category_id"]:
          sourceId,
        mode,
      },
      (data) =>
        `${client.slug} : ${data.cloned ?? data.assigned ?? 0} produit(s) ${mode === "clone" ? "cloné(s)" : "lié(s)"}.`
    )

  const addDomain = () =>
    post(
      `/admin/clients/${client.id}/domains`,
      "POST",
      { domain: domain.trim() },
      (data) => {
        const dns = data.dns as { type: string; name: string; value: string } | undefined
        return dns
          ? `Domaine ${domain.trim()} enregistré — DNS à créer : ${dns.type} ${dns.name} → ${dns.value}.`
          : `Domaine ${domain.trim()} enregistré.`
      }
    )

  const removeDomain = (d: string) =>
    post(
      `/admin/clients/${client.id}/domains`,
      "DELETE",
      { domain: d },
      () => `Domaine ${d} retiré.`
    )

  const options = productSource === "collection" ? collections : categories

  return (
    <div
      style={{
        marginTop: "0.5rem",
        padding: "0.75rem",
        border: "1px solid #e5e7eb",
        borderRadius: "6px",
        background: "#f9fafb",
        display: "grid",
        gap: "1rem",
        gridTemplateColumns: "1fr 1fr 1fr",
      }}
    >
      <div>
        <h3 style={{ fontSize: "13px", marginBottom: "0.5rem" }}>
          Compte merchant
        </h3>
        <input
          style={{ ...input, marginBottom: "0.35rem" }}
          type="email"
          placeholder="Email du merchant"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          style={{ ...input, marginBottom: "0.35rem" }}
          type="password"
          placeholder="Mot de passe (8+ caractères)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <input
          style={{ ...input, marginBottom: "0.35rem" }}
          placeholder="Prénom (optionnel)"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
        <input
          style={{ ...input, marginBottom: "0.5rem" }}
          placeholder="Nom (optionnel)"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
        <button
          style={btn(true)}
          disabled={busy || !email.trim() || password.length < 8}
          onClick={createMember}
        >
          Créer le compte
        </button>
      </div>

      <div>
        <h3 style={{ fontSize: "13px", marginBottom: "0.5rem" }}>
          Produits de la niche
        </h3>
        <select
          style={{ ...input, marginBottom: "0.35rem" }}
          value={productSource}
          onChange={(e) => {
            setProductSource(e.target.value)
            setSourceId("")
          }}
        >
          <option value="collection">Par collection</option>
          <option value="category">Par catégorie</option>
        </select>
        <select
          style={{ ...input, marginBottom: "0.35rem" }}
          value={sourceId}
          onChange={(e) => setSourceId(e.target.value)}
        >
          <option value="">Choisir…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          style={{ ...input, marginBottom: "0.5rem" }}
          value={mode}
          onChange={(e) => setMode(e.target.value as "link" | "clone")}
        >
          <option value="clone">Cloner (copie indépendante)</option>
          <option value="link">Lier (partage du catalogue)</option>
        </select>
        <button
          style={btn(true)}
          disabled={busy || !sourceId}
          onClick={addProducts}
        >
          Ajouter les produits
        </button>
      </div>

      <div>
        <h3 style={{ fontSize: "13px", marginBottom: "0.5rem" }}>Domaines</h3>
        {(client.domains ?? []).map((d) => (
          <div
            key={d}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "13px",
              marginBottom: "0.25rem",
            }}
          >
            <span>{d}</span>
            <button style={btn()} disabled={busy} onClick={() => removeDomain(d)}>
              Retirer
            </button>
          </div>
        ))}
        <input
          style={{ ...input, marginBottom: "0.35rem" }}
          placeholder="boutique-client.com"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
        />
        <button
          style={btn(true)}
          disabled={busy || !domain.trim()}
          onClick={addDomain}
        >
          Ajouter le domaine
        </button>
      </div>
    </div>
  )
}

const Clients = () => {
  const [clients, setClients] = useState<ClientRow[]>([])
  const [fileClients, setFileClients] = useState<string[]>([])
  const [current, setCurrent] = useState<string>("")
  const [newName, setNewName] = useState("")
  const [newDomain, setNewDomain] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [collections, setCollections] = useState<Option[]>([])
  const [categories, setCategories] = useState<Option[]>([])
  const [denied, setDenied] = useState<boolean | null>(null)

  const load = () => {
    fetch("/admin/clients")
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error)
          return
        }
        setClients(data.clients ?? [])
        setFileClients(data.fileClients ?? [])
        setCurrent(data.current ?? "")
      })
      .catch(() => setError("Impossible de charger les boutiques"))

    fetch("/admin/collections?limit=200&fields=id,title")
      .then((res) => res.json())
      .then((data) =>
        setCollections(
          (data.collections ?? []).map((c: { id: string; title: string }) => ({
            id: c.id,
            label: c.title,
          }))
        )
      )
      .catch(() => undefined)

    fetch("/admin/product-categories?limit=200&fields=id,name")
      .then((res) => res.json())
      .then((data) =>
        setCategories(
          (data.product_categories ?? []).map(
            (c: { id: string; name: string }) => ({ id: c.id, label: c.name })
          )
        )
      )
      .catch(() => undefined)
  }

  useEffect(() => {
    // The page is super-admin only: merchant users (metadata.client_id) get a
    // denied screen. The API enforces the same check server-side.
    fetch("/admin/users/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const isMerchant = Boolean(
          data?.user?.metadata?.client_id
        )
        setDenied(isMerchant)
        if (!isMerchant) {
          load()
        }
      })
      .catch(() => setDenied(false))
  }, [])

  const call = async (
    client: ClientRow,
    action: () => Promise<Response>,
    doneMessage: string
  ) => {
    setBusyId(client.id)
    setError(null)
    setNotice(null)
    try {
      const res = await action()
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? "Action impossible")
      }
      if (data.failed?.length) {
        const details = (data.failed as string[])
          .map((step) => `${step} : ${data.steps?.[step]?.error ?? "échec"}`)
          .join(" · ")
        setError(`${client.slug} : étapes en échec. ${details}`)
      } else {
        setNotice(doneMessage)
      }
      load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusyId(null)
    }
  }

  const provision = (client: ClientRow) =>
    call(
      client,
      () =>
        fetch("/admin/clients/provision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: client.slug,
            name: client.name,
            contact_email: client.contact_email ?? undefined,
            domain: client.domains?.[0],
          }),
        }),
      `${client.slug} provisionné : canal + clé publishable créés${client.status === "pending" ? ", demande approuvée" : ""}.`
    )

  const deliver = (client: ClientRow) =>
    call(
      client,
      () =>
        fetch(`/admin/clients/${client.id}/deliver`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ generate_content: true }),
        }),
      `${client.slug} livrée. Les accès sont envoyés par e-mail au contact.`
    )

  const markPaid = (client: ClientRow) =>
    call(
      client,
      () => fetch(`/admin/clients/${client.id}/mark-paid`, { method: "POST" }),
      `${client.slug} : virement enregistré, la livraison démarre.`
    )

  const refreshTexts = (client: ClientRow) => {
    if (!window.confirm(`Remplacer les conditions et politiques de ${client.slug} par les textes actuels ?`)) return
    call(
      client,
      () => fetch(`/admin/clients/${client.id}/refresh-texts`, { method: "POST" }),
      `${client.slug} : textes juridiques actualisés.`
    )
  }

  const refund = (client: ClientRow) => {
    const byApi = client.config?.delivery?.paymentMethod === "kkiapay"
    const question = byApi
      ? `Rembourser les frais de ${client.slug} via KKiaPay ?`
      : `Avez-vous déjà remboursé ${client.slug} depuis FedaPay ou votre banque ? Confirmer l'enregistre.`
    if (!window.confirm(question)) return
    call(
      client,
      () =>
        fetch(`/admin/clients/${client.id}/refund`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ manual: !byApi }),
        }),
      `${client.slug} : remboursement enregistré.`
    )
  }

  const subscriptionPaid = (client: ClientRow) => {
    if (!window.confirm(`Un mois d'abonnement reçu de ${client.slug} ?`)) return
    call(
      client,
      () => fetch(`/admin/clients/${client.id}/subscription`, { method: "POST" }),
      `${client.slug} : mois d'abonnement enregistré.`
    )
  }

  const setStatus = (client: ClientRow, status: string, label: string) =>
    call(
      client,
      () =>
        fetch(`/admin/clients/${client.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }),
      `${client.slug} : ${label}.`
    )

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch("/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          domain: newDomain.trim() || undefined,
          contact_email: newEmail.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? "Erreur lors de la création")
      }
      const c = data.client
      setNotice(
        `Boutique "${c.slug}" provisionnée — storefront : ${c.storefront_url ?? "à déployer"}, clé : ${c.publishable_key ?? "n/a"}`
      )
      setNewName("")
      setNewDomain("")
      setNewEmail("")
      load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (denied === null) {
    return <div style={{ padding: "2rem" }}>Chargement…</div>
  }
  if (denied) {
    return (
      <div style={{ padding: "2rem" }}>
        <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Boutiques</h1>
        <p style={{ color: "#b91c1c" }}>
          Accès réservé au super-administrateur de la plateforme.
        </p>
      </div>
    )
  }

  const pending = clients.filter((c) => c.status === "pending")
  const others = clients.filter((c) => c.status !== "pending")

  return (
    <div style={{ padding: "2rem", maxWidth: "860px" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Boutiques</h1>
      <p style={{ marginBottom: "1.5rem", color: "#666" }}>
        Multi-clients mutualisé : chaque boutique a son sales channel et sa clé
        publishable. Le storefront est déployé sur Vercel quand{" "}
        <code>VERCEL_TOKEN</code>/<code>VERCEL_GIT_REPO</code> sont configurés.
        Boutique locale active : <code>{current || "default"}</code>.
      </p>

      {error && (
        <p
          style={{
            padding: "0.5rem 0.75rem",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "6px",
            color: "#b91c1c",
          }}
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          style={{
            padding: "0.5rem 0.75rem",
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: "6px",
            color: "#15803d",
          }}
        >
          {notice}
        </p>
      )}

      {pending.length > 0 && (
        <div style={{ marginBottom: "2rem" }}>
          <h2 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>
            Demandes en attente ({pending.length})
          </h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {pending.map((client) => (
              <li
                key={client.id}
                style={{
                  padding: "0.75rem",
                  border: "1px solid #fbbf24",
                  background: "#fffbeb",
                  borderRadius: "6px",
                  marginBottom: "0.5rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <span>
                  <strong>{client.name}</strong> ({client.slug}) —{" "}
                  {client.contact_email ?? "pas d'email"}
                  {client.domains?.length ? ` — ${client.domains.join(", ")}` : ""}
                </span>
                <span style={{ display: "flex", gap: "0.5rem" }}>
                  <button
                    style={btn(true)}
                    disabled={busyId === client.id}
                    onClick={() => provision(client)}
                  >
                    Approuver + provisionner
                  </button>
                  <button
                    style={btn(true)}
                    disabled={busyId === client.id}
                    onClick={() => deliver(client)}
                  >
                    Livrer la boutique
                  </button>
                  <button
                    style={btn()}
                    disabled={busyId === client.id}
                    onClick={() => markPaid(client)}
                  >
                    Virement reçu
                  </button>
                  {client.config?.delivery?.paidAt && !client.config.delivery.refundedAt && (
                    <button
                      style={btn()}
                      disabled={busyId === client.id}
                      onClick={() => refund(client)}
                    >
                      Rembourser
                    </button>
                  )}
                  <button
                    style={btn()}
                    disabled={busyId === client.id}
                    onClick={() => setStatus(client, "rejected", "rejetée")}
                  >
                    Rejeter
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>
          Clients ({others.length})
        </h2>
        {others.length === 0 ? (
          <p>Aucun client provisionné.</p>
        ) : (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "14px",
            }}
          >
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "2px solid #e5e7eb" }}>
                <th style={{ padding: "0.5rem" }}>Boutique</th>
                <th style={{ padding: "0.5rem" }}>Statut</th>
                <th style={{ padding: "0.5rem" }}>Storefront</th>
                <th style={{ padding: "0.5rem" }}>Clé publishable</th>
                <th style={{ padding: "0.5rem" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {others.map((client) => (
                <FragmentRow
                  key={client.id}
                  client={client}
                  expanded={expandedId === client.id}
                  toggle={() =>
                    setExpandedId(expandedId === client.id ? null : client.id)
                  }
                  busy={busyId === client.id}
                  onProvision={() => provision(client)}
                  onDeliver={() => deliver(client)}
                  onRefreshTexts={() => refreshTexts(client)}
                  onRefund={() => refund(client)}
                  onSubscriptionPaid={() => subscriptionPaid(client)}
                  onSuspend={() => setStatus(client, "suspended", "suspendu")}
                  onReactivate={() => setStatus(client, "active", "réactivé")}
                  collections={collections}
                  categories={categories}
                  onDone={(m) => {
                    setNotice(m)
                    setError(null)
                    load()
                  }}
                  onError={(m) => {
                    setError(m || null)
                    setNotice(null)
                  }}
                />
              ))}
            </tbody>
          </table>
        )}
        {fileClients.length > 0 && (
          <p style={{ marginTop: "0.75rem", fontSize: "12px", color: "#6b7280" }}>
            Dossiers legacy <code>clients/</code> : {fileClients.join(", ")}
          </p>
        )}
      </div>

      <form
        onSubmit={handleCreate}
        style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
      >
        <h2 style={{ fontSize: "1.1rem" }}>Créer + provisionner une boutique</h2>
        <div>
          <label
            htmlFor="new-client-name"
            style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
          >
            Slug de la boutique
          </label>
          <input
            id="new-client-name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="mon-client"
            style={{
              width: "100%",
              padding: "0.5rem",
              fontSize: "14px",
              border: "1px solid #e5e7eb",
              borderRadius: "6px",
            }}
          />
        </div>
        <div>
          <label
            htmlFor="new-client-email"
            style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
          >
            Email de contact (optionnel)
          </label>
          <input
            id="new-client-email"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="merchant@example.com"
            style={{
              width: "100%",
              padding: "0.5rem",
              fontSize: "14px",
              border: "1px solid #e5e7eb",
              borderRadius: "6px",
            }}
          />
        </div>
        <div>
          <label
            htmlFor="new-client-domain"
            style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600 }}
          >
            Domaine (optionnel)
          </label>
          <input
            id="new-client-domain"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="boutique-exemple.com"
            style={{
              width: "100%",
              padding: "0.5rem",
              fontSize: "14px",
              border: "1px solid #e5e7eb",
              borderRadius: "6px",
            }}
          />
        </div>
        <button type="submit" disabled={loading} style={{ ...btn(true), padding: "0.5rem 1.5rem" }}>
          {loading ? "Provisioning…" : "Créer la boutique"}
        </button>
        {error && <span style={{ color: "#dc2626" }}>{error}</span>}
        {notice && <span style={{ color: "#16a34a" }}>{notice}</span>}
      </form>
    </div>
  )
}

type FragmentRowProps = {
  client: ClientRow
  expanded: boolean
  toggle: () => void
  busy: boolean
  onProvision: () => void
  onDeliver: () => void
  onRefreshTexts: () => void
  onRefund: () => void
  onSubscriptionPaid: () => void
  onSuspend: () => void
  onReactivate: () => void
  collections: Option[]
  categories: Option[]
  onDone: (message: string) => void
  onError: (message: string) => void
}

const FragmentRow = ({
  client,
  expanded,
  toggle,
  busy,
  onProvision,
  onDeliver,
  onRefreshTexts,
  onRefund,
  onSubscriptionPaid,
  onSuspend,
  onReactivate,
  collections,
  categories,
  onDone,
  onError,
}: FragmentRowProps) => (
  <>
    <tr style={{ borderBottom: expanded ? "none" : "1px solid #e5e7eb" }}>
      <td style={{ padding: "0.5rem" }}>
        <strong>{client.name}</strong>
        <br />
        <span style={{ color: "#6b7280", fontSize: "12px" }}>
          {client.slug}
          {client.domains?.length ? ` · ${client.domains.join(", ")}` : ""}
        </span>
        {client.error && (
          <div style={{ color: "#b91c1c", fontSize: "12px" }}>
            {client.error}
          </div>
        )}
      </td>
      <td style={{ padding: "0.5rem" }}>
        <span
          style={{
            padding: "0.15rem 0.5rem",
            borderRadius: "999px",
            fontSize: "12px",
            color: "white",
            background: statusColors[client.status] ?? "#6b7280",
          }}
        >
          {statusLabel[client.status] ?? client.status}
        </span>
      </td>
      <td style={{ padding: "0.5rem" }}>
        {client.storefront_url ? (
          <a href={client.storefront_url} target="_blank" rel="noreferrer">
            {client.storefront_url}
          </a>
        ) : (
          "—"
        )}
      </td>
      <td
        style={{
          padding: "0.5rem",
          fontFamily: "monospace",
          fontSize: "12px",
        }}
      >
        {client.publishable_key ?? "—"}
      </td>
      <td style={{ padding: "0.5rem" }}>
        <span style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {(client.status === "active" ||
            client.status === "failed" ||
            client.status === "suspended") && (
            <button style={btn()} disabled={busy} onClick={onProvision}>
              Reprovisionner
            </button>
          )}
          {client.status === "active" && (
            <button style={btn()} disabled={busy} onClick={onDeliver}>
              Livrer
            </button>
          )}
          {client.status === "active" && (
            <button style={btn()} disabled={busy} onClick={onSuspend}>
              Suspendre
            </button>
          )}
          {client.status === "active" && (
            <button style={btn()} disabled={busy} onClick={onRefreshTexts}>
              Textes juridiques
            </button>
          )}
          {client.config?.delivery?.paidAt && !client.config.delivery.refundedAt && (
            <button style={btn()} disabled={busy} onClick={onRefund}>
              Rembourser
            </button>
          )}
          {(client.status === "active" || client.status === "suspended") && (
            <button style={btn()} disabled={busy} onClick={onSubscriptionPaid}>
              Mois reçu
            </button>
          )}
          {client.status === "suspended" && (
            <button style={btn()} disabled={busy} onClick={onReactivate}>
              Réactiver
            </button>
          )}
          <button style={btn()} disabled={busy} onClick={toggle}>
            {expanded ? "Fermer" : "Gérer"}
          </button>
        </span>
      </td>
    </tr>
    {expanded && (
      <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
        <td colSpan={5}>
          <ClientManager
            client={client}
            collections={collections}
            categories={categories}
            onDone={onDone}
            onError={onError}
          />
        </td>
      </tr>
    )}
  </>
)

// No label: the route stays reachable at /app/clients for the super-admin but
// never appears in the sidebar — merchant users must not see a Boutiques menu.
export const config = defineRouteConfig({
  rank: 9,
})

export default Clients
