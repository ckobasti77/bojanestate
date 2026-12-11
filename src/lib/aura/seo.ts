import type { Metadata } from "next";
import type { Locale } from "./nav";

type PageKey = "home" | "location" | "phases" | "about" | "contact" | "apartments";

const PATHS: Record<PageKey, Record<Locale, string>> = {
  home: { sr: "/", en: "/en" },
  location: { sr: "/lokacija", en: "/en/location" },
  phases: { sr: "/faze", en: "/en/phases" },
  about: { sr: "/o-nama", en: "/en/about-us" },
  contact: { sr: "/kontakt", en: "/en/contact" },
  apartments: { sr: "/stanovi", en: "/en/apartments" },
};

const COPY: Record<PageKey, Record<Locale, { title: string; description: string }>> = {
  home: {
    sr: {
      title: "Aura Voždovac | Novogradnja na Trošarini, Beograd",
      description:
        "Novogradnja Aura Voždovac na Trošarini u Beogradu – stanovi, garaža, ostave i moderna infrastruktura. Idealno za život i investiciju.",
    },
    en: {
      title: "Aura Voždovac | New residential building in Trošarina, Belgrade",
      description:
        "Aura Voždovac, a new residential building in Trošarina, Belgrade – apartments, garage, storage units and modern infrastructure. Made for living and investing.",
    },
  },
  location: {
    sr: {
      title: "Lokacija | Aura Voždovac",
      description:
        "Aura Voždovac je na Trošarini: škole, vrtići, prodavnice, zelenilo i brza veza sa centrom Beograda.",
    },
    en: {
      title: "Location | Aura Voždovac",
      description:
        "Aura Voždovac sits in Trošarina: schools, kindergartens, shops, green space and a quick link to central Belgrade.",
    },
  },
  phases: {
    sr: {
      title: "Faze izgradnje | Aura Voždovac",
      description:
        "Faze izgradnje kompleksa Aura Voždovac, stanovi, poslovni prostori, garaža i ostave.",
    },
    en: {
      title: "Construction phases | Aura Voždovac",
      description:
        "The construction phases of Aura Voždovac: apartments, commercial units, garage and storage units.",
    },
  },
  about: {
    sr: {
      title: "O nama | Aura Voždovac",
      description: "Investitor i tim iza projekta Aura Voždovac na Trošarini u Beogradu.",
    },
    en: {
      title: "About us | Aura Voždovac",
      description: "The investor and the team behind Aura Voždovac in Trošarina, Belgrade.",
    },
  },
  contact: {
    sr: {
      title: "Kontakt | Aura Voždovac",
      description:
        "Pošaljite upit za stanove u Aura Voždovac ili nas pozovite. Prodajni ured: Gostivarska 32/21, Voždovac.",
    },
    en: {
      title: "Contact | Aura Voždovac",
      description:
        "Send an enquiry about apartments in Aura Voždovac or call us. Sales office: Gostivarska 32/21, Voždovac.",
    },
  },
  apartments: {
    sr: {
      title: "Stanovi | Aura Voždovac",
      description:
        "Izaberite stan direktno na zgradi: sve strane, raspoloživost, kvadratura i spratovi za Aura Voždovac.",
    },
    en: {
      title: "Apartments | Aura Voždovac",
      description:
        "Pick an apartment right on the building: every side, availability, size and floor for Aura Voždovac.",
    },
  },
};

/** Per-page title, description, canonical, hreflang twins and Open Graph locale. */
export function pageMetadata(key: PageKey, locale: Locale): Metadata {
  const { title, description } = COPY[key][locale];
  const url = PATHS[key][locale];
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: { sr: PATHS[key].sr, en: PATHS[key].en },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Aura Voždovac",
      locale: locale === "en" ? "en_US" : "sr_RS",
      type: "website",
      images: [{ url: "/sites/auravozdovac/og-image.png", width: 1200, height: 630, alt: "Aura Voždovac" }],
    },
  };
}
