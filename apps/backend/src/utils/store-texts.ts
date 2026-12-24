// Texts generated for a new store, in the languages the platform offers.
// They are plain starting points and should be reviewed for each country.
const TEXTS = {
  fr: {
    publisher: "Éditeur",
    address: "Adresse",
    email: "E-mail",
    phone: "Téléphone",
    registration: "Immatriculation",
    rights: "Tous droits réservés.",
    catalogue: "Voir le catalogue",
    delivery: "Livraison",
    free: "Offerte",
    payment: "Paiement",
    cashOnDelivery: "À la livraison ou par virement",
    contact: "Contact",
    links: {"shipping": "Livraison", "returns": "Retours", "privacy": "Confidentialité", "contact": "Contact", "legal": "Mentions légales", "terms": "CGV"},
    shippingPolicy: (name: string, price: string | undefined, c: string) =>
      [`${name} livre les commandes à l'adresse indiquée au moment de l'achat.`, price && `Frais de livraison : ${price}.`, `Le délai est confirmé après la commande. Contact : ${c}`]
        .filter(Boolean)
        .join("\n\n"),
    returnsPolicy: (name: string, c: string) =>
      [`Pour un retour ou une réclamation concernant une commande passée chez ${name}, contactez : ${c}`, `Les droits prévus par la loi de votre pays s'appliquent.`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} utilise vos nom, adresse, e-mail et téléphone uniquement pour traiter, livrer et suivre vos commandes.`, `Ces données ne sont pas vendues. Vous pouvez demander à les consulter, les corriger ou les supprimer : ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Toute commande passée sur la boutique ${name} vaut acceptation des prix et descriptions affichés au moment de l'achat.`, `Les prix sont ceux affichés, hors frais de livraison indiqués avant validation.`, `Pour toute question ou litige, contactez : ${c}. Les droits prévus par la loi de votre pays s'appliquent.`].join("\n\n"),
  },
  en: {
    publisher: "Publisher",
    address: "Address",
    email: "Email",
    phone: "Phone",
    registration: "Registration number",
    rights: "All rights reserved.",
    catalogue: "See the catalogue",
    delivery: "Delivery",
    free: "Free",
    payment: "Payment",
    cashOnDelivery: "On delivery or by bank transfer",
    contact: "Contact",
    links: {"shipping": "Shipping", "returns": "Returns", "privacy": "Privacy", "contact": "Contact", "legal": "Legal notice", "terms": "Terms of sale"},
    shippingPolicy: (name: string, price: string | undefined, c: string) =>
      [`${name} delivers orders to the address given at checkout.`, price && `Delivery fee: ${price}.`, `The delivery time is confirmed after ordering. Contact: ${c}`]
        .filter(Boolean)
        .join("\n\n"),
    returnsPolicy: (name: string, c: string) =>
      [`For a return or a complaint about an order from ${name}, contact: ${c}`, `The rights granted by the law of your country apply.`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} uses your name, address, email and phone only to process, deliver and follow up your orders.`, `This data is not sold. You can ask to see, correct or delete it: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Ordering from ${name} means accepting the prices and descriptions shown at the time of purchase.`, `Prices are as displayed; delivery fees are shown before you confirm.`, `For any question or dispute, contact: ${c}. The rights granted by the law of your country apply.`].join("\n\n"),
  },
  de: {
    publisher: "Anbieter",
    address: "Anschrift",
    email: "E-Mail",
    phone: "Telefon",
    registration: "Registernummer",
    rights: "Alle Rechte vorbehalten.",
    catalogue: "Zum Sortiment",
    delivery: "Lieferung",
    free: "Kostenlos",
    payment: "Zahlung",
    cashOnDelivery: "Bei Lieferung oder per Überweisung",
    contact: "Kontakt",
    links: {"shipping": "Versand", "returns": "Rückgabe", "privacy": "Datenschutz", "contact": "Kontakt", "legal": "Impressum", "terms": "AGB"},
    shippingPolicy: (name: string, price: string | undefined, c: string) =>
      [`${name} liefert Bestellungen an die beim Kauf angegebene Adresse.`, price && `Versandkosten: ${price}.`, `Die Lieferzeit wird nach der Bestellung bestätigt. Kontakt: ${c}`]
        .filter(Boolean)
        .join("\n\n"),
    returnsPolicy: (name: string, c: string) =>
      [`Für Rücksendungen oder Reklamationen zu einer Bestellung bei ${name} wenden Sie sich an: ${c}`, `Es gelten die gesetzlichen Rechte Ihres Landes.`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} verwendet Ihren Namen, Ihre Adresse, E-Mail-Adresse und Telefonnummer nur, um Ihre Bestellungen zu bearbeiten, zu liefern und nachzuverfolgen.`, `Die Daten werden nicht verkauft. Sie können Auskunft, Berichtigung oder Löschung verlangen: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Mit einer Bestellung bei ${name} akzeptieren Sie die beim Kauf angezeigten Preise und Beschreibungen.`, `Es gelten die angezeigten Preise; Versandkosten werden vor Abschluss der Bestellung angezeigt.`, `Bei Fragen oder Streitfällen wenden Sie sich an: ${c}. Es gelten die gesetzlichen Rechte Ihres Landes.`].join("\n\n"),
  },
  es: {
    publisher: "Titular",
    address: "Dirección",
    email: "Correo",
    phone: "Teléfono",
    registration: "Número de registro",
    rights: "Todos los derechos reservados.",
    catalogue: "Ver el catálogo",
    delivery: "Envío",
    free: "Gratis",
    payment: "Pago",
    cashOnDelivery: "Contra entrega o por transferencia",
    contact: "Contacto",
    links: {"shipping": "Envíos", "returns": "Devoluciones", "privacy": "Privacidad", "contact": "Contacto", "legal": "Aviso legal", "terms": "Condiciones de venta"},
    shippingPolicy: (name: string, price: string | undefined, c: string) =>
      [`${name} entrega los pedidos en la dirección indicada al comprar.`, price && `Gastos de envío: ${price}.`, `El plazo se confirma después del pedido. Contacto: ${c}`]
        .filter(Boolean)
        .join("\n\n"),
    returnsPolicy: (name: string, c: string) =>
      [`Para una devolución o reclamación sobre un pedido de ${name}, póngase en contacto: ${c}`, `Se aplican los derechos previstos por la ley de su país.`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} usa su nombre, dirección, correo y teléfono solo para tramitar, entregar sus pedidos y hacer su seguimiento.`, `Estos datos no se venden. Puede pedir consultarlos, corregirlos o borrarlos: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Al hacer un pedido en ${name} se aceptan los precios y descripciones mostrados en el momento de la compra.`, `Los precios son los mostrados; los gastos de envío aparecen antes de confirmar.`, `Para cualquier duda o litigio, póngase en contacto: ${c}. Se aplican los derechos previstos por la ley de su país.`].join("\n\n"),
  },
  pt: {
    publisher: "Responsável",
    address: "Endereço",
    email: "E-mail",
    phone: "Telefone",
    registration: "Número de registro",
    rights: "Todos os direitos reservados.",
    catalogue: "Ver o catálogo",
    delivery: "Entrega",
    free: "Grátis",
    payment: "Pagamento",
    cashOnDelivery: "Na entrega ou por transferência",
    contact: "Contato",
    links: {"shipping": "Entregas", "returns": "Devoluções", "privacy": "Privacidade", "contact": "Contato", "legal": "Aviso legal", "terms": "Condições de venda"},
    shippingPolicy: (name: string, price: string | undefined, c: string) =>
      [`${name} entrega os pedidos no endereço informado na compra.`, price && `Taxa de entrega: ${price}.`, `O prazo é confirmado após o pedido. Contato: ${c}`]
        .filter(Boolean)
        .join("\n\n"),
    returnsPolicy: (name: string, c: string) =>
      [`Para devolução ou reclamação sobre um pedido em ${name}, contate: ${c}`, `Aplicam-se os direitos previstos na lei do seu país.`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} usa seu nome, endereço, e-mail e telefone apenas para processar, entregar e acompanhar seus pedidos.`, `Esses dados não são vendidos. Você pode pedir para consultá-los, corrigi-los ou excluí-los: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Ao fazer um pedido em ${name}, você aceita os preços e descrições exibidos no momento da compra.`, `Valem os preços exibidos; a taxa de entrega aparece antes da confirmação.`, `Em caso de dúvida ou litígio, entre em contato: ${c}. Aplicam-se os direitos previstos na lei do seu país.`].join("\n\n"),
  },
}

export const STORE_LOCALES = Object.keys(TEXTS)

export function storeTexts(locale: string) {
  return TEXTS[locale as keyof typeof TEXTS] ?? TEXTS.en
}
