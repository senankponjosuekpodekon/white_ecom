import { platformGateways } from "../platform-payments"

describe("platform payments", () => {
  const before = { ...process.env }
  afterEach(() => {
    process.env = { ...before }
  })

  it("offers only the providers that are set up and take the currency", () => {
    process.env.PLATFORM_CURRENCY = "eur"
    process.env.PLATFORM_STRIPE_SECRET_KEY = "sk"
    process.env.FEDAPAY_SECRET_KEY = "sk"
    process.env.PLATFORM_PAYPAL_CLIENT_ID = "id"
    delete process.env.PLATFORM_PAYPAL_CLIENT_SECRET
    delete process.env.PLATFORM_PAYSTACK_SECRET_KEY
    delete process.env.KKIAPAY_PUBLIC_KEY
    expect(platformGateways()).toEqual(["stripe"])
    process.env.PLATFORM_CURRENCY = "xof"
    expect(platformGateways()).toEqual(["stripe", "fedapay"])
  })
})
