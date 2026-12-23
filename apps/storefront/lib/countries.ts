// ISO 3166-1 alpha-2 codes; names come from Intl so they follow the locale.
const CODES =
  "ad ae af ag al am ao ar at au az ba bb bd be bf bg bh bi bj bn bo br bs bt bw by bz ca cd cf cg ch ci cl cm cn co cr cu cv cy cz de dj dk dm do dz ec ee eg er es et fi fj fm fr ga gb gd ge gh gm gn gq gr gt gw gy hn hr ht hu id ie il in iq ir is it jm jo jp ke kg kh ki km kn kr kw kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mr mt mu mv mw mx my mz na ne ng ni nl no np nr nz om pa pe pg ph pk pl ps pt pw py qa ro rs ru rw sa sb sc sd se sg si sk sl sm sn so sr ss st sv sy sz td tg th tj tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vn vu ws ye za zm zw"

export const COUNTRY_CODES = CODES.split(" ")

export const CURRENCY_CODES =
  "eur usd gbp xof xaf ngn ghs kes zar mad tnd dzd egp rwf tzs ugx cdf gnf mga mur cad chf sek nok dkk pln aud nzd jpy cny hkd sgd inr aed sar try brl mxn".split(" ")

const CURRENCY_BY_COUNTRY: Record<string, string> = Object.fromEntries(
  (
    [
      ["eur", "at be cy de ee es fi fr gr hr ie it lt lu lv mt nl pt si sk"],
      ["xof", "bf bj ci gw ml ne sn tg"],
      ["xaf", "cf cg cm ga gq td"],
      ["usd", "ec sv us"],
      ["aud", "au"], ["cad", "ca"], ["chf", "ch li"], ["gbp", "gb"],
      ["ngn", "ng"], ["ghs", "gh"], ["kes", "ke"], ["zar", "za"],
      ["mad", "ma"], ["tnd", "tn"], ["dzd", "dz"], ["egp", "eg"],
      ["rwf", "rw"], ["tzs", "tz"], ["ugx", "ug"], ["cdf", "cd"],
      ["gnf", "gn"], ["mga", "mg"], ["mur", "mu"], ["sek", "se"],
      ["nok", "no"], ["dkk", "dk"], ["pln", "pl"], ["nzd", "nz"],
      ["jpy", "jp"], ["cny", "cn"], ["hkd", "hk"], ["sgd", "sg"],
      ["inr", "in"], ["aed", "ae"], ["sar", "sa"], ["try", "tr"],
      ["brl", "br"], ["mxn", "mx"],
    ] as const
  ).flatMap(([currency, countries]) =>
    countries.split(" ").map((country) => [country, currency])
  )
)

export const currencyFor = (country: string) =>
  CURRENCY_BY_COUNTRY[country] ?? "usd"

export function countryOptions(codes: string[], locale: string) {
  const names = new Intl.DisplayNames([locale], { type: "region" })
  return codes
    .map((code) => ({ code, name: names.of(code.toUpperCase()) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, locale))
}
