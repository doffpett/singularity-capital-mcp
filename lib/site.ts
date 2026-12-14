export const SITE_URL = "https://www.singularity.capital"
export const COMPANY_REGISTRATION = "916916779"
export const COMPANY_REGISTER_URL = `https://virksomhet.brreg.no/en/oppslag/enheter/${COMPANY_REGISTRATION}`

export const COMPANY = {
  name: "Singularity Capital AS",
  description: "Singularity Capital AS is an investment company in Bergen, Norway, investing in people, technology and ideas for a more efficient and more human future.",
  founder: "Christoffer Pettersen",
  location: "Bergen, Norway",
  email: "doff@doff.no",
  telephone: "+47 907 37 363",
  linkedin: "https://www.linkedin.com/in/doffpett/",
  focus: ["AI and automation", "Financial infrastructure", "Developer tools", "Human-centered software", "New models of work"],
} as const

export const COMPANY_LANGUAGES = ["en", "nb"] as const
export type CompanyLanguage = typeof COMPANY_LANGUAGES[number]

/** Hand-translated public facts shared by REST and MCP. */
export function getPublicCompany(language: CompanyLanguage = "en") {
  return {
    ...COMPANY,
    description: language === "nb"
      ? "Singularity Capital AS er et investeringsselskap i Bergen, Norge, som investerer i mennesker, teknologi og ideer for en mer effektiv og mer menneskelig fremtid."
      : COMPANY.description,
    location: language === "nb" ? "Bergen, Norge" : COMPANY.location,
    focus: language === "nb"
      ? ["KI og automatisering", "Finansiell infrastruktur", "Utviklerverktøy", "Programvare med mennesket i sentrum", "Nye arbeidsformer"]
      : [...COMPANY.focus],
    url: SITE_URL,
  }
}

export const ORGANIZATION_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: COMPANY.name,
      legalName: COMPANY.name,
      identifier: { "@type": "PropertyValue", propertyID: "Norwegian organisation number", value: COMPANY_REGISTRATION },
      sameAs: [COMPANY_REGISTER_URL],
      url: SITE_URL,
      description: COMPANY.description,
      logo: `${SITE_URL}/icon-dark-32x32.png`,
      email: COMPANY.email,
      telephone: COMPANY.telephone,
      address: { "@type": "PostalAddress", addressLocality: "Bergen", addressCountry: "NO" },
      founder: { "@id": `${SITE_URL}/#founder` },
      knowsAbout: COMPANY.focus,
      contactPoint: { "@type": "ContactPoint", email: COMPANY.email, telephone: COMPANY.telephone, contactType: "General enquiries" },
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#founder`,
      name: COMPANY.founder,
      sameAs: [COMPANY.linkedin, "https://github.com/doffpett"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: COMPANY.name,
      description: COMPANY.description,
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en",
    },
  ],
}
