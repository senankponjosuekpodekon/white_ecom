// Turns what the merchant typed at sign-up into the store's first texts. Only
// uses their own words and details: no claim is invented.
export type SignupDetails = {
  name: string
  description?: string
  email?: string | null
  phone?: string
  address?: string
  legalName?: string
  registrationNumber?: string
}

const LABELS = {
  fr: { publisher: "Éditeur", address: "Adresse", email: "E-mail", phone: "Téléphone", registration: "Immatriculation", rights: "Tous droits réservés." },
  en: { publisher: "Publisher", address: "Address", email: "Email", phone: "Phone", registration: "Registration number", rights: "All rights reserved." },
  de: { publisher: "Anbieter", address: "Anschrift", email: "E-Mail", phone: "Telefon", registration: "Registernummer", rights: "Alle Rechte vorbehalten." },
}

export function signupContent(details: SignupDetails, locale: string) {
  const t = LABELS[locale as keyof typeof LABELS] ?? LABELS.en
  const { name, description, email, phone, address, legalName, registrationNumber } = details

  const mentions =
    legalName && address
      ? [
          `${t.publisher} : ${legalName}`,
          `${t.address} : ${address}`,
          email && `${t.email} : ${email}`,
          phone && `${t.phone} : ${phone}`,
          registrationNumber && `${t.registration} : ${registrationNumber}`,
        ]
          .filter(Boolean)
          .join("\n\n")
      : undefined

  return {
    hero: { title: name, ...(description ? { subtitle: description } : {}) },
    site: { ...(description ? { description } : {}) },
    footer: { text: t.rights },
    contact: {
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      ...(address ? { address } : {}),
    },
    ...(mentions ? { legal: { mentions } } : {}),
    homePage: {
      sections: [
        {
          type: "hero",
          enabled: true,
          options: {
            slides: [
              {
                title: name,
                subtitle: description ?? "",
                cta: locale === "fr" ? "Voir le catalogue" : locale === "de" ? "Zum Sortiment" : "See the catalogue",
                ctaHref: "/products",
                image: "",
              },
            ],
          },
        },
        { type: "featured_products", enabled: true, options: { limit: 8 } },
        { type: "social_proof", enabled: true },
      ],
    },
  }
}
