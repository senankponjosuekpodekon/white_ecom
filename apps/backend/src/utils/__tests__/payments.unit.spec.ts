import { createFedapayPayment, setupFee, refundKkiapay, verifyFedapay, verifyKkiapay } from "../payments"

const answer = (body: unknown, ok = true) =>
  ({ ok, status: ok ? 200 : 401, json: async () => body }) as Response

describe("setup fee payments", () => {
  const fetchMock = jest.fn()
  beforeEach(() => {
    fetchMock.mockReset()
    global.fetch = fetchMock
  })

  it("is free unless a fee is set", () => {
    delete process.env.SETUP_FEE
    expect(setupFee()).toBe(0)
    process.env.SETUP_FEE = "328000"
    expect(setupFee()).toBe(328000)
    delete process.env.SETUP_FEE
  })

  it("creates a FedaPay transaction then its payment link", async () => {
    fetchMock
      .mockResolvedValueOnce(answer({ "v1/transaction": { id: 7 } }))
      .mockResolvedValueOnce(answer({ token: "t", url: "https://pay.test/t" }))
    await expect(
      createFedapayPayment({ amount: 100, description: "d", callbackUrl: "https://a.test", email: "a@a.test", clientId: "c1" })
    ).resolves.toEqual({ transactionId: "7", url: "https://pay.test/t" })
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/transactions\/7\/token$/)
  })

  it("uses the hosts of KKiaPay's own libraries", async () => {
    process.env.KKIAPAY_SANDBOX = "true"
    fetchMock.mockResolvedValueOnce(answer({ code: "SUCCESS" }))
    await refundKkiapay("t1")
    expect(fetchMock.mock.calls[0][0]).toBe("https://api-sandbox.kkiapay.me/api/v1/transactions/revert")
    delete process.env.KKIAPAY_SANDBOX
  })

  it("accepts only what the provider reports as paid", async () => {
    fetchMock.mockResolvedValueOnce(answer({ status: "pending", amount: 100 }))
    await expect(verifyFedapay("1")).resolves.toBeNull()
    fetchMock.mockResolvedValueOnce(answer({ status: "approved", amount: 100 }))
    await expect(verifyFedapay("1")).resolves.toEqual({ amount: 100 })
    fetchMock.mockResolvedValueOnce(answer({ status: "FAILED" }))
    await expect(verifyKkiapay("x")).resolves.toBeNull()
    fetchMock.mockResolvedValueOnce(answer({}, false))
    await expect(verifyKkiapay("x")).rejects.toThrow("401")
  })
})
