import { toCsv } from "../csv"

describe("csv export", () => {
  it("quotes separators and neutralises formulas", () => {
    const csv = toCsv(["name", "total"], [['=HYPERLINK("x")', -5], ["Ada, \"A\"", 12.5]])
    expect(csv).toContain('"\'=HYPERLINK(""x"")",-5')
    expect(csv).toContain('"Ada, ""A""",12.5')
  })
})
