// Setup fee paid before a store is delivered. A webhook or a browser return is
// only a hint: a payment counts once the provider confirms it to the server.
export type PaymentProof = { amount: number; currency?: string; binding?: string; fields?: string[] }

export const setupFee = () => Math.max(0, Math.round(Number(process.env.SETUP_FEE) || 0))

export const bankDetails = () => process.env.BANK_TRANSFER_DETAILS?.trim() || ""

export const fedapayEnabled = () => !!process.env.FEDAPAY_SECRET_KEY

export const kkiapayEnabled = () =>
  !!(
    process.env.KKIAPAY_PUBLIC_KEY &&
    process.env.KKIAPAY_PRIVATE_KEY &&
    process.env.KKIAPAY_SECRET
  )

export const kkiapaySandbox = () => process.env.KKIAPAY_SANDBOX === "true"

const fedapayUrl = () =>
  process.env.FEDAPAY_API_URL ||
  (process.env.FEDAPAY_SANDBOX === "true"
    ? "https://sandbox-api.fedapay.com/v1"
    : "https://api.fedapay.com/v1")

const kkiapayUrl = () =>
  process.env.KKIAPAY_API_URL ||
  (kkiapaySandbox() ? "https://api-sandbox.kkiapay.me" : "https://api.kkiapay.me")

async function call(url: string, init: RequestInit): Promise<any> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`Payment provider answered ${res.status}`)
  return res.json()
}

const fedapay = (path: string, body?: unknown) =>
  call(`${fedapayUrl()}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${process.env.FEDAPAY_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

// Some responses wrap the object in "v1/transaction", others do not.
const unwrap = (body: any) => body?.["v1/transaction"] ?? body

export async function createFedapayPayment(input: {
  amount: number
  description: string
  callbackUrl: string
  email: string
  clientId: string
}): Promise<{ transactionId: string; url: string }> {
  const transaction = unwrap(
    await fedapay("/transactions", {
      description: input.description,
      amount: input.amount,
      currency: { iso: "XOF" },
      callback_url: input.callbackUrl,
      customer: { email: input.email },
      custom_metadata: { client_id: input.clientId },
    })
  )
  const { url } = await fedapay(`/transactions/${transaction.id}/token`, {})
  if (!transaction.id || !url) throw new Error("Unexpected FedaPay answer")
  return { transactionId: String(transaction.id), url }
}

export async function inspectFedapay(
  transactionId: string
): Promise<{ status?: string; amount: number }> {
  const transaction = unwrap(
    await fedapay(`/transactions/${encodeURIComponent(transactionId)}`)
  )
  return { status: transaction?.status, amount: Number(transaction?.amount) }
}

/** Refreshes the hosted-checkout URL of an existing transaction. */
export async function fedapayPaymentUrl(transactionId: string): Promise<string> {
  const { url } = await fedapay(`/transactions/${encodeURIComponent(transactionId)}/token`, {})
  if (!url) throw new Error("Unexpected FedaPay answer")
  return url
}

/** The proof of an approved transaction, or null while it is not approved. */
export async function verifyFedapay(transactionId: string): Promise<PaymentProof | null> {
  const transaction = await inspectFedapay(transactionId)
  return ["approved", "transferred"].includes(transaction.status ?? "")
    ? { amount: transaction.amount }
    : null
}

const kkiapay = (path: string, transactionId: string) =>
  call(`${kkiapayUrl()}/api/v1/transactions/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-api-key": process.env.KKIAPAY_PUBLIC_KEY!,
      "x-private-key": process.env.KKIAPAY_PRIVATE_KEY!,
      "x-secret-key": process.env.KKIAPAY_SECRET!,
    },
    body: JSON.stringify({ transactionId }),
  })

export async function verifyKkiapay(transactionId: string): Promise<PaymentProof | null> {
  const body = await kkiapay("status", transactionId)
  if (body?.status !== "SUCCESS") return null
  const binding = body.partnerId ?? body.stateData?.partnerId ?? body.state
  return {
    amount: Number(body.amount),
    binding: binding ? String(binding) : undefined,
    // Field names only, to diagnose an answer that cannot be matched.
    fields: Object.keys(body),
  }
}

export async function refundKkiapay(transactionId: string) {
  const body = await kkiapay("revert", transactionId)
  if (body?.code !== "SUCCESS" && body?.status !== "SUCCESS") {
    throw new Error("KKiaPay did not accept the refund")
  }
}
