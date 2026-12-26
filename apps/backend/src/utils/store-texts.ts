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
      [`Acheteurs de l'Union européenne ou du Royaume-Uni : vous disposez de 14 jours à compter de la réception pour vous rétracter, sans motif. Au Brésil, ce délai est de 7 jours. Ailleurs, la loi de votre pays s'applique.`, `Pour exercer ce droit, écrivez au vendeur dans le délai, puis renvoyez les articles sous 14 jours. Le remboursement intervient sous 14 jours après votre demande ; il peut être différé jusqu'à réception des articles. Les frais de renvoi sont à votre charge, sauf article défectueux ou loi contraire.`, `La rétractation ne s'applique pas notamment aux articles personnalisés, périssables, ou d'hygiène descellés.`, `Article défectueux ou non conforme : les garanties légales de votre pays s'appliquent.`, `Contact du vendeur (${name}) : ${c}`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} est responsable des données collectées sur cette boutique : nom, adresse, e-mail, téléphone, compte client et commandes.`, `Elles servent à exécuter votre commande (contrat), à respecter les obligations comptables (obligation légale) et à répondre à vos demandes. Elles ne sont pas vendues.`, `Elles sont accessibles aux prestataires nécessaires : hébergement, envoi d'e-mails, transport et, le cas échéant, paiement. Certains peuvent être situés hors de votre pays.`, `Elles sont conservées le temps nécessaire à la commande, puis pendant la durée imposée par la loi.`, `Des cookies nécessaires gardent votre panier, votre langue et votre devise. La mesure d'audience n'a lieu qu'avec votre accord.`, `Vous pouvez demander l'accès, la correction, la suppression, la limitation ou la portabilité de vos données, et vous opposer à leur traitement. Vous pouvez aussi saisir l'autorité de protection des données de votre pays.`, `Contact : ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Ces conditions s'appliquent aux ventes de ${name} ; l'identité du vendeur figure dans les mentions légales.`, `Les prix sont affichés dans la devise choisie, taxes indiquées comprises. Les frais de livraison sont affichés avant validation. Des droits de douane peuvent s'ajouter pour une livraison à l'étranger.`, `La vente est conclue à la confirmation de la commande. Le paiement se fait par les moyens proposés au moment de la commande.`, `Le droit de rétractation et les retours sont décrits sur la page Retours. Les garanties légales s'appliquent.`, `En cas de litige, contactez d'abord le vendeur. Vous conservez les protections impératives de votre pays et pouvez saisir un médiateur ou le tribunal compétent.`, `Contact : ${c}`].join("\n\n"),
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
      [`Buyers in the European Union or the United Kingdom: you have 14 days from receipt to withdraw, without giving a reason. In Brazil the period is 7 days. Elsewhere, the law of your country applies.`, `To use this right, write to the seller within that period, then send the items back within 14 days. You are refunded within 14 days of your notice; the refund may be held until the items arrive. You pay the return shipping, unless the item is defective or the law says otherwise.`, `Withdrawal does not apply in particular to personalised, perishable, or unsealed hygiene items.`, `Defective or non-conforming items: the legal guarantees of your country apply.`, `Seller contact (${name}): ${c}`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} is responsible for the data collected on this store: name, address, email, phone, customer account and orders.`, `It is used to carry out your order (contract), to meet accounting duties (legal obligation) and to answer your requests. It is not sold.`, `It is accessible to the providers needed for this: hosting, email, carriers and, where applicable, payment. Some may be located outside your country.`, `It is kept for as long as the order requires, then for the period required by law.`, `Necessary cookies keep your cart, language and currency. Audience measurement only happens with your consent.`, `You can ask for access, correction, deletion, restriction or portability of your data, and object to its processing. You can also complain to your country's data protection authority.`, `Contact: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`These terms apply to sales by ${name}; the seller is identified in the legal notice.`, `Prices are shown in the chosen currency, including the taxes indicated. Delivery fees are shown before you confirm. Customs duties may be added for delivery abroad.`, `The sale is concluded when the order is confirmed. Payment is made by the methods offered at checkout.`, `Withdrawal and returns are described on the Returns page. Legal guarantees apply.`, `In case of dispute, contact the seller first. You keep the mandatory protections of your country and may go to a mediator or the competent court.`, `Contact: ${c}`].join("\n\n"),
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
      [`Käufer in der Europäischen Union oder im Vereinigten Königreich: Sie können innerhalb von 14 Tagen ab Erhalt ohne Angabe von Gründen widerrufen. In Brasilien beträgt die Frist 7 Tage. Andernorts gilt das Recht Ihres Landes.`, `Teilen Sie dem Verkäufer den Widerruf innerhalb der Frist mit und senden Sie die Ware binnen 14 Tagen zurück. Die Erstattung erfolgt binnen 14 Tagen nach Ihrer Mitteilung; sie kann bis zum Eingang der Ware zurückgehalten werden. Die Rücksendekosten tragen Sie, außer bei mangelhafter Ware oder abweichendem Gesetz.`, `Kein Widerrufsrecht besteht insbesondere bei personalisierter oder verderblicher Ware und bei entsiegelten Hygieneartikeln.`, `Bei mangelhafter oder nicht vertragsgemäßer Ware gelten die gesetzlichen Gewährleistungsrechte Ihres Landes.`, `Kontakt des Verkäufers (${name}): ${c}`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} ist für die in diesem Shop erhobenen Daten verantwortlich: Name, Anschrift, E-Mail, Telefon, Kundenkonto und Bestellungen.`, `Sie dienen der Abwicklung Ihrer Bestellung (Vertrag), der Erfüllung von Buchhaltungspflichten (rechtliche Verpflichtung) und der Beantwortung Ihrer Anfragen. Sie werden nicht verkauft.`, `Zugriff haben die dafür nötigen Dienstleister: Hosting, E-Mail-Versand, Transport und gegebenenfalls Zahlung. Einige können außerhalb Ihres Landes sitzen.`, `Die Daten werden so lange gespeichert, wie die Bestellung es erfordert, danach für die gesetzlich vorgeschriebene Dauer.`, `Notwendige Cookies speichern Warenkorb, Sprache und Währung. Eine Reichweitenmessung erfolgt nur mit Ihrer Einwilligung.`, `Sie können Auskunft, Berichtigung, Löschung, Einschränkung oder Übertragung Ihrer Daten verlangen und der Verarbeitung widersprechen. Sie können sich auch bei der Datenschutzbehörde Ihres Landes beschweren.`, `Kontakt: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Diese Bedingungen gelten für Verkäufe von ${name}; der Verkäufer ist im Impressum genannt.`, `Die Preise werden in der gewählten Währung inklusive der angegebenen Steuern angezeigt. Versandkosten sehen Sie vor Abschluss der Bestellung. Bei Lieferung ins Ausland können Zollgebühren anfallen.`, `Der Vertrag kommt mit der Bestätigung der Bestellung zustande. Bezahlt wird mit den beim Bestellen angebotenen Zahlungsarten.`, `Widerruf und Rückgabe sind auf der Seite Rückgabe beschrieben. Die gesetzliche Gewährleistung gilt.`, `Bei Streitigkeiten wenden Sie sich zuerst an den Verkäufer. Zwingende Schutzvorschriften Ihres Landes bleiben bestehen; Sie können eine Schlichtungsstelle oder das zuständige Gericht anrufen.`, `Kontakt: ${c}`].join("\n\n"),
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
      [`Compradores de la Unión Europea o del Reino Unido: dispone de 14 días desde la recepción para desistir, sin indicar motivo. En Brasil el plazo es de 7 días. En otros países se aplica su ley.`, `Para ejercer este derecho, escriba al vendedor dentro del plazo y devuelva los artículos en 14 días. El reembolso se hace en los 14 días siguientes a su aviso; puede retenerse hasta recibir los artículos. Los gastos de devolución corren de su cuenta, salvo artículo defectuoso o ley en contrario.`, `El desistimiento no se aplica, en particular, a artículos personalizados, perecederos o de higiene desprecintados.`, `Artículo defectuoso o no conforme: se aplican las garantías legales de su país.`, `Contacto del vendedor (${name}): ${c}`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} es responsable de los datos recogidos en esta tienda: nombre, dirección, correo, teléfono, cuenta de cliente y pedidos.`, `Se usan para cumplir su pedido (contrato), atender obligaciones contables (obligación legal) y responder a sus solicitudes. No se venden.`, `Acceden a ellos los proveedores necesarios: alojamiento, envío de correos, transporte y, en su caso, pago. Algunos pueden estar fuera de su país.`, `Se conservan el tiempo que requiera el pedido y después el plazo que exija la ley.`, `Las cookies necesarias guardan su cesta, idioma y moneda. La medición de audiencia solo se realiza con su consentimiento.`, `Puede pedir el acceso, la rectificación, la supresión, la limitación o la portabilidad de sus datos, y oponerse a su tratamiento. También puede reclamar ante la autoridad de protección de datos de su país.`, `Contacto: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Estas condiciones se aplican a las ventas de ${name}; el vendedor está identificado en el aviso legal.`, `Los precios se muestran en la moneda elegida, con los impuestos indicados incluidos. Los gastos de envío se muestran antes de confirmar. En envíos al extranjero pueden añadirse aranceles.`, `La venta se perfecciona al confirmarse el pedido. El pago se hace con los medios ofrecidos al comprar.`, `El desistimiento y las devoluciones se describen en la página Devoluciones. Se aplican las garantías legales.`, `En caso de conflicto, contacte primero al vendedor. Conserva las protecciones imperativas de su país y puede acudir a un mediador o al tribunal competente.`, `Contacto: ${c}`].join("\n\n"),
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
      [`No Brasil, você tem 7 dias a partir do recebimento para desistir da compra, sem justificar. Na União Europeia e no Reino Unido, o prazo é de 14 dias. Em outros países, vale a lei local.`, `Para exercer esse direito, escreva ao vendedor dentro do prazo e devolva os produtos em até 14 dias. O reembolso é feito em até 14 dias após o aviso e pode aguardar o recebimento dos produtos. O frete de devolução é por sua conta, salvo produto com defeito ou quando a lei determinar o contrário (como no Brasil).`, `A desistência não se aplica, em especial, a produtos personalizados, perecíveis ou de higiene com o lacre rompido.`, `Produto com defeito ou em desacordo: valem as garantias legais do seu país.`, `Contato do vendedor (${name}): ${c}`].join("\n\n"),
    privacyPolicy: (name: string, c: string) =>
      [`${name} é responsável pelos dados coletados nesta loja: nome, endereço, e-mail, telefone, conta de cliente e pedidos.`, `Eles servem para cumprir seu pedido (contrato), atender obrigações contábeis (obrigação legal) e responder às suas solicitações. Não são vendidos.`, `Têm acesso os fornecedores necessários: hospedagem, envio de e-mails, transporte e, se for o caso, pagamento. Alguns podem estar fora do seu país.`, `São guardados pelo tempo que o pedido exigir e depois pelo prazo previsto em lei.`, `Cookies necessários guardam seu carrinho, idioma e moeda. A medição de audiência só acontece com o seu consentimento.`, `Você pode pedir acesso, correção, exclusão, limitação ou portabilidade dos seus dados e se opor ao tratamento. Também pode reclamar à autoridade de proteção de dados do seu país.`, `Contato: ${c}`].join("\n\n"),
    terms: (name: string, c: string) =>
      [`Estas condições valem para as vendas de ${name}; o vendedor está identificado nas informações legais.`, `Os preços são exibidos na moeda escolhida, com os impostos indicados incluídos. O frete é mostrado antes da confirmação. Entregas no exterior podem ter taxas alfandegárias.`, `A venda se conclui com a confirmação do pedido. O pagamento é feito pelos meios oferecidos na compra.`, `A desistência e as devoluções estão descritas na página Trocas e devoluções. Valem as garantias legais.`, `Em caso de conflito, fale primeiro com o vendedor. Você mantém as proteções obrigatórias do seu país e pode recorrer a um órgão de defesa do consumidor ou ao tribunal competente.`, `Contato: ${c}`].join("\n\n"),
  },
}

export const STORE_LOCALES = Object.keys(TEXTS)

export function storeTexts(locale: string) {
  return TEXTS[locale as keyof typeof TEXTS] ?? TEXTS.en
}
