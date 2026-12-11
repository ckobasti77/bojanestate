export type Locale = "sr" | "en";

// Nav link table extracted from the source site's nav bundle (SR <-> EN).
export const navLinks = [
  { sr: { href: "/lokacija", label: "Lokacija" }, en: { href: "/en/location", label: "Location" } },
  { sr: { href: "/stanovi", label: "Stanovi" }, en: { href: "/en/apartments", label: "Apartments" } },
  { sr: { href: "/faze", label: "Faze" }, en: { href: "/en/phases", label: "Phases" } },
  { sr: { href: "/o-nama", label: "O investitoru" }, en: { href: "/en/about-us", label: "About us" } },
  { sr: { href: "/kontakt", label: "Kontakt" }, en: { href: "/en/contact", label: "Contact" } },
] as const;

const pathSwitch: Record<string, string> = {
  "/": "/en",
  "/lokacija": "/en/location",
  "/stanovi": "/en/apartments",
  "/faze": "/en/phases",
  "/o-nama": "/en/about-us",
  "/kontakt": "/en/contact",
  "/en": "/",
  "/en/location": "/lokacija",
  "/en/apartments": "/stanovi",
  "/en/phases": "/faze",
  "/en/about-us": "/o-nama",
  "/en/contact": "/kontakt",
};

export function getLang(pathname: string): Locale {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "sr";
}

export function switchPath(pathname: string, target: Locale): string {
  if (getLang(pathname) === target) return pathname;
  const base = pathname.replace(/\/$/, "") || "/";
  return pathSwitch[base] ?? (target === "en" ? "/en" : "/");
}

export function homeHref(locale: Locale): string {
  return locale === "en" ? "/en" : "/";
}

export const IMG = "/sites/auravozdovac/images";
export const ICONS = "/sites/auravozdovac/icons";
export const VIDEO = "/sites/auravozdovac/video";
export const FONTS = "/sites/auravozdovac/fonts";