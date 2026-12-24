// Turns what the merchant typed at sign-up into the store's first texts. Only
// their own words and details are used: nothing is claimed on their behalf.
import { TEMPLATES, type TemplateId } from "./templates"
import { storeTexts } from "./store-texts"

export type SignupDetails = {
  name: string
  description?: string
  email?: string | null
  phone?: string
  address?: string
  legalName?: string
  registrationNumber?: string
  template?: TemplateId
  deliveryFee?: number
  currency?: string
  cashOnDelivery?: boolean
}

export function signupContent(details: SignupDetails, locale: string) {
  const t = storeTexts(locale)
  const { name, description, email, phone, address, legalName, registrationNumber } = details
  const contactLine = [email, phone].filter(Boolean).join(" · ")

  const identity = [
    legalName && `${t.publisher} : ${legalName}`,
    address && `${t.address} : ${address}`,
    email && `${t.email} : ${email}`,
    phone && `${t.phone} : ${phone}`,
    registrationNumber && `${t.registration} : ${registrationNumber}`,
  ]
    .filter(Boolean)
    .join("\n\n")
  const mentions = legalName && address ? identity : undefined

  const price =
    details.deliveryFee !== undefined && details.currency
      ? new Intl.NumberFormat(locale, {
          style: "currency",
          currency: details.currency.toUpperCase(),
        }).format(details.deliveryFee)
      : undefined

  const features = [
    price && { title: t.delivery, text: details.deliveryFee ? price : t.free },
    details.cashOnDelivery && { title: t.payment, text: t.cashOnDelivery },
    contactLine && { title: t.contact, text: contactLine },
  ].filter(Boolean) as { title: string; text: string }[]

  const sections = TEMPLATES[details.template ?? "classic"].sections

  return {
    hero: { title: name, ...(description ? { subtitle: description } : {}) },
    site: { ...(description ? { description } : {}) },
    footer: {
      text: t.rights,
      links: ["shipping", "returns", "privacy", "contact", "legal", "terms"].map(
        (page) => ({ label: t.links[page as keyof typeof t.links], href: `/${locale}/${page}` })
      ),
    },
    features,
    contact: {
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      ...(address ? { address } : {}),
    },
    policies: {
      shipping: t.shippingPolicy(name, price, contactLine),
      returns: t.returnsPolicy(name, contactLine),
      privacy: t.privacyPolicy(name, contactLine),
    },
    legal: {
      ...(mentions ? { mentions } : {}),
      terms: t.terms(name, contactLine),
    },
    homePage: {
      sections: sections.map((type) =>
        type === "hero"
          ? {
              type,
              enabled: true,
              options: {
                slides: [
                  {
                    title: name,
                    subtitle: description ?? "",
                    cta: t.catalogue,
                    ctaHref: "/products",
                    image: "",
                  },
                ],
              },
            }
          : type === "featured_products"
            ? { type, enabled: true, options: { limit: 8 } }
            : { type, enabled: true }
      ),
    },
  }
}
