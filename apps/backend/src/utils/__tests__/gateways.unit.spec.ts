import { GATEWAYS, paypalAmount, paystackAmount, stripeAmount, takes } from "../gateways"
import { open, seal } from "../secret-box"

describe("payment gateways", () => {
  it("writes amounts the way each provider counts them", () => {
    expect(stripeAmount(10.99, "usd")).toBe(1099)
    expect(stripeAmount(4500, "XOF")).toBe(4500)
    expect(paystackAmount(4500)).toBe(450000)
    expect(paypalAmount(10, "eur")).toBe("10.00")
    expect(paypalAmount(1500, "jpy")).toBe("1500")
  })

  it("only offers a provider for a currency it takes", () => {
    expect(takes(GATEWAYS.stripe, "brl")).toBe(true)
    expect(takes(GATEWAYS.paypal, "xof")).toBe(false)
    expect(takes(GATEWAYS.fedapay, "eur")).toBe(false)
    expect(takes(GATEWAYS.paystack, "NGN")).toBe(true)
  })

  it("keeps stored keys unreadable and tamper proof", () => {
    process.env.PAYMENT_ENCRYPTION_KEY = "test"
    const sealed = seal({ secret_key: "sk_live_1" })
    expect(sealed).not.toContain("sk_live_1")
    expect(open(sealed)).toEqual({ secret_key: "sk_live_1" })
    expect(open(sealed.slice(0, -4) + "AAAA")).toBeNull()
    delete process.env.PAYMENT_ENCRYPTION_KEY
  })

  it("still reads keys sealed before PAYMENT_ENCRYPTION_KEY was configured", () => {
    process.env.JWT_SECRET = "legacy-jwt"
    delete process.env.PAYMENT_ENCRYPTION_KEY
    const legacy = seal({ secret_key: "sk_live_legacy" })
    process.env.PAYMENT_ENCRYPTION_KEY = "new-payment-key"
    expect(open(legacy)).toEqual({ secret_key: "sk_live_legacy" })
    expect(open(seal({ secret_key: "sk_live_new" }))).toEqual({ secret_key: "sk_live_new" })
    delete process.env.PAYMENT_ENCRYPTION_KEY
    delete process.env.JWT_SECRET
  })
})
