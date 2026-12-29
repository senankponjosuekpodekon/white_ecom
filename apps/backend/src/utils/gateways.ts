// Online payment providers a store (or the platform) can plug its own account
// into. Every one is redirect based, and a payment only counts once the
// provider confirms it to the server.
export type Keys = Record<string, string>

export type GatewayId = "stripe" | "paypal" | "paystack" | "fedapay" | "kkiapay"

export type PaymentRequest = {
  amount: number
  currency: string
  /** Our own unique reference, sent to the provider. */
  reference: string
  description: string
  email: string
  returnUrl: string
  cancelUrl: string
}

/** `transaction` identifies the money, for a later refund. */
export type Receipt = { transaction: string }

export type Gateway = {
  id: GatewayId
  label: string
  fields: { name: string; label: string; secret: boolean }[]
  /** Currencies the provider takes; null when it takes nearly all of them. */
  currencies: string[] | null
  /** Missing when the provider is a widget rather than a redirect (KKiaPay). */
  create?: (keys: Keys, request: PaymentRequest, sandbox: boolean) => Promise<{ ref: string; url: string }>
  check: (keys: Keys, ref: string, expected: PaymentRequest, sandbox: boolean) => Promise<Receipt | null>
  /** Missing when refunds are made on the provider's own dashboard. */
  refund?: (keys: Keys, transaction: string, amount: number, currency: string, sandbox: boolean, key?: string) => Promise<void>
}

const ZERO_DECIMAL = new Set([
  "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "vnd", "vuv", "xaf", "xof", "xpf",
])

export const stripeAmount = (amount: number, currency: string) =>
  Math.round(ZERO_DECIMAL.has(currency.toLowerCase()) ? amount : amount * 100)

const PAYPAL_WHOLE = new Set(["huf", "jpy", "twd"])

export const paypalAmount = (amount: number, currency: string) =>
  amount.toFixed(PAYPAL_WHOLE.has(currency.toLowerCase()) ? 0 : 2)

// Paystack multiplies every currency by 100, including XOF which has no cents.
export const paystackAmount = (amount: number) => Math.round(amount * 100)

/** Test keys point the API elsewhere in automated checks only. */
const base = (name: string, live: string, test = live, sandbox = false) =>
  process.env[`${name}_API_URL`] || (sandbox ? test : live)

async function call(url: string, init: RequestInit): Promise<any> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`Payment provider answered ${res.status}`)
  return res.json()
}

const json = (token: string, body?: unknown): RequestInit => ({
  method: body ? "POST" : "GET",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  ...(body ? { body: JSON.stringify(body) } : {}),
})

const covers = (paid: number, expected: number) => Math.round(paid * 100) >= Math.round(expected * 100)

const stripeUrl = () => base("STRIPE", "https://api.stripe.com/v1")

const stripeForm = (keys: Keys, fields: Record<string, string>): RequestInit => ({
  method: "POST",
  headers: {
    Authorization: `Bearer ${keys.secret_key}`,
    "Content-Type": "application/x-www-form-urlencoded",
  },
  body: new URLSearchParams(fields).toString(),
})

const stripe: Gateway = {
  id: "stripe",
  label: "Stripe",
  fields: [{ name: "secret_key", label: "Secret key (sk_…)", secret: true }],
  currencies: null,
  async create(keys, r) {
    const session = await call(
      `${stripeUrl()}/checkout/sessions`,
      stripeForm(keys, {
        mode: "payment",
        success_url: r.returnUrl,
        cancel_url: r.cancelUrl,
        client_reference_id: r.reference,
        customer_email: r.email,
        "line_items[0][quantity]": "1",
        "line_items[0][price_data][currency]": r.currency.toLowerCase(),
        "line_items[0][price_data][unit_amount]": String(stripeAmount(r.amount, r.currency)),
        "line_items[0][price_data][product_data][name]": r.description,
      })
    )
    return { ref: session.id, url: session.url }
  },
  async check(keys, ref, expected) {
    const s = await call(`${stripeUrl()}/checkout/sessions/${encodeURIComponent(ref)}`, {
      headers: { Authorization: `Bearer ${keys.secret_key}` },
    })
    const ok =
      s.payment_status === "paid" &&
      s.client_reference_id === expected.reference &&
      String(s.currency).toLowerCase() === expected.currency.toLowerCase() &&
      s.amount_total >= stripeAmount(expected.amount, expected.currency)
    return ok ? { transaction: String(s.payment_intent) } : null
  },
  async refund(keys, transaction, amount, currency, _sandbox, key) {
    const request = stripeForm(keys, {
      payment_intent: transaction,
      amount: String(stripeAmount(amount, currency)),
    })
    // Asked twice with the same key, the provider refunds once.
    if (key) (request.headers as Record<string, string>)["Idempotency-Key"] = key
    await call(`${stripeUrl()}/refunds`, request)
  },
}

const paypalUrl = (sandbox: boolean) =>
  base("PAYPAL", "https://api-m.paypal.com", "https://api-m.sandbox.paypal.com", sandbox)

async function paypalToken(keys: Keys, sandbox: boolean): Promise<string> {
  const basic = Buffer.from(`${keys.client_id}:${keys.client_secret}`).toString("base64")
  const body = await call(`${paypalUrl(sandbox)}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  })
  return body.access_token
}

const paypal: Gateway = {
  id: "paypal",
  label: "PayPal",
  fields: [
    { name: "client_id", label: "Client ID", secret: false },
    { name: "client_secret", label: "Client secret", secret: true },
  ],
  currencies: [
    "aud", "brl", "cad", "cny", "czk", "dkk", "eur", "hkd", "huf", "ils", "jpy", "myr", "mxn",
    "twd", "nzd", "nok", "php", "pln", "gbp", "rub", "sgd", "sek", "chf", "thb", "usd",
  ],
  async create(keys, r, sandbox) {
    const token = await paypalToken(keys, sandbox)
    const order = await call(
      `${paypalUrl(sandbox)}/v2/checkout/orders`,
      json(token, {
        intent: "CAPTURE",
        purchase_units: [
          {
            custom_id: r.reference,
            description: r.description.slice(0, 127),
            amount: {
              currency_code: r.currency.toUpperCase(),
              value: paypalAmount(r.amount, r.currency),
            },
          },
        ],
        application_context: {
          return_url: r.returnUrl,
          cancel_url: r.cancelUrl,
          user_action: "PAY_NOW",
          shipping_preference: "NO_SHIPPING",
        },
      })
    )
    const approve = order.links?.find((l: any) => ["approve", "payer-action"].includes(l.rel))
    if (!order.id || !approve) throw new Error("Unexpected PayPal answer")
    return { ref: order.id, url: approve.href }
  },
  async check(keys, ref, expected, sandbox) {
    const token = await paypalToken(keys, sandbox)
    const url = `${paypalUrl(sandbox)}/v2/checkout/orders/${encodeURIComponent(ref)}`
    let order = await call(url, json(token))
    // The buyer approved: the money moves only when we capture it.
    if (order.status === "APPROVED") order = await call(`${url}/capture`, json(token, {}))
    const capture = order.purchase_units?.[0]?.payments?.captures?.[0]
    const unit = order.purchase_units?.[0]
    const ok =
      order.status === "COMPLETED" &&
      capture?.status === "COMPLETED" &&
      (capture.custom_id ?? unit?.custom_id) === expected.reference &&
      capture.amount.currency_code === expected.currency.toUpperCase() &&
      covers(Number(capture.amount.value), Number(paypalAmount(expected.amount, expected.currency)))
    return ok ? { transaction: String(capture.id) } : null
  },
  async refund(keys, transaction, amount, currency, sandbox, key) {
    const token = await paypalToken(keys, sandbox)
    const request = json(token, {
      amount: { currency_code: currency.toUpperCase(), value: paypalAmount(amount, currency) },
    })
    if (key) (request.headers as Record<string, string>)["PayPal-Request-Id"] = key
    await call(
      `${paypalUrl(sandbox)}/v2/payments/captures/${encodeURIComponent(transaction)}/refund`,
      request
    )
  },
}

const paystackUrl = () => base("PAYSTACK", "https://api.paystack.co")

const paystack: Gateway = {
  id: "paystack",
  label: "Paystack",
  fields: [{ name: "secret_key", label: "Secret key (sk_…)", secret: true }],
  currencies: ["ngn", "ghs", "zar", "kes", "usd", "xof"],
  async create(keys, r) {
    const body = await call(
      `${paystackUrl()}/transaction/initialize`,
      json(keys.secret_key, {
        email: r.email,
        amount: paystackAmount(r.amount),
        currency: r.currency.toUpperCase(),
        reference: r.reference,
        callback_url: r.returnUrl,
      })
    )
    if (!body.data?.authorization_url) throw new Error("Unexpected Paystack answer")
    return { ref: r.reference, url: body.data.authorization_url }
  },
  async check(keys, ref, expected) {
    const body = await call(
      `${paystackUrl()}/transaction/verify/${encodeURIComponent(ref)}`,
      json(keys.secret_key)
    )
    const data = body.data
    const ok =
      data?.status === "success" &&
      data.reference === expected.reference &&
      String(data.currency).toLowerCase() === expected.currency.toLowerCase() &&
      data.amount >= paystackAmount(expected.amount)
    return ok ? { transaction: String(data.reference) } : null
  },
  async refund(keys, transaction, amount) {
    await call(
      `${paystackUrl()}/refund`,
      json(keys.secret_key, { transaction, amount: paystackAmount(amount) })
    )
  },
}

const fedapayUrl = (sandbox: boolean) =>
  base("FEDAPAY", "https://api.fedapay.com/v1", "https://sandbox-api.fedapay.com/v1", sandbox)

// Some FedaPay answers wrap the object in "v1/transaction", others do not.
const unwrap = (body: any) => body?.["v1/transaction"] ?? body

const fedapay: Gateway = {
  id: "fedapay",
  label: "FedaPay",
  fields: [{ name: "secret_key", label: "Clé secrète / Secret key", secret: true }],
  currencies: ["xof"],
  async create(keys, r, sandbox) {
    const url = fedapayUrl(sandbox)
    const transaction = unwrap(
      await call(
        `${url}/transactions`,
        json(keys.secret_key, {
          description: r.description,
          amount: Math.round(r.amount),
          currency: { iso: "XOF" },
          callback_url: r.returnUrl,
          customer: { email: r.email },
          custom_metadata: { reference: r.reference },
        })
      )
    )
    const link = await call(`${url}/transactions/${transaction.id}/token`, json(keys.secret_key, {}))
    if (!transaction.id || !link.url) throw new Error("Unexpected FedaPay answer")
    return { ref: String(transaction.id), url: link.url }
  },
  async check(keys, ref, expected, sandbox) {
    const transaction = unwrap(
      await call(`${fedapayUrl(sandbox)}/transactions/${encodeURIComponent(ref)}`, json(keys.secret_key))
    )
    const ok =
      ["approved", "transferred"].includes(transaction?.status) &&
      Number(transaction.amount) >= Math.round(expected.amount)
    return ok ? { transaction: ref } : null
  },
}

const kkiapayUrl = (sandbox: boolean) =>
  base("KKIAPAY", "https://api.kkiapay.me", "https://api-sandbox.kkiapay.me", sandbox)

const kkiapayCall = (keys: Keys, path: string, transactionId: string, sandbox: boolean) =>
  call(`${kkiapayUrl(sandbox)}/api/v1/transactions/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-api-key": keys.public_key,
      "x-private-key": keys.private_key,
      "x-secret-key": keys.secret,
    },
    body: JSON.stringify({ transactionId }),
  })

const kkiapay: Gateway = {
  id: "kkiapay",
  label: "KKiaPay",
  fields: [
    { name: "public_key", label: "Public key", secret: false },
    { name: "private_key", label: "Private key", secret: true },
    { name: "secret", label: "Secret", secret: true },
  ],
  currencies: ["xof"],
  // `ref` is the transaction the widget reports; it must name our reference.
  async check(keys, ref, expected, sandbox) {
    const body = await kkiapayCall(keys, "status", ref, sandbox)
    const binding = body?.partnerId ?? body?.stateData?.partnerId ?? body?.state
    const ok =
      body?.status === "SUCCESS" &&
      String(binding ?? "") === expected.reference &&
      Number(body.amount) >= Math.round(expected.amount)
    return ok ? { transaction: ref } : null
  },
  async refund(keys, transaction, _amount, _currency, sandbox) {
    const body = await kkiapayCall(keys, "revert", transaction, sandbox)
    if (body?.code !== "SUCCESS" && body?.status !== "SUCCESS") {
      throw new Error("KKiaPay did not accept the refund")
    }
  },
}

export const GATEWAYS: Record<GatewayId, Gateway> = { stripe, paypal, paystack, fedapay, kkiapay }

export const takes = (gateway: Gateway, currency: string) =>
  !gateway.currencies || gateway.currencies.includes(currency.toLowerCase())

export const configured = (gateway: Gateway, keys: Keys | undefined) =>
  !!keys && gateway.fields.every((f) => !!keys[f.name])
