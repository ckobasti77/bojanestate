import type { Metadata } from "next";
import { RootShell } from "@/components/sites/auravozdovac/RootShell";

export const metadata: Metadata = {
  metadataBase: new URL("https://auravozdovac.rs"),
  title: "Aura Voždovac | Novogradnja na Trošarini, Beograd",
  description:
    "Novogradnja Aura Voždovac na Trošarini u Beogradu – stanovi, garaža, ostave i moderna infrastruktura. Idealno za život i investiciju.",
  openGraph: {
    title: "Aura Voždovac | Novogradnja na Trošarini",
    description:
      "Savremeni stanovi na Voždovcu – Trošarina, Beograd. Idealno za život i investiciju.",
    url: "https://auravozdovac.rs",
    siteName: "Aura Voždovac",
    locale: "sr_RS",
    type: "website",
    images: [
      {
        url: "/sites/auravozdovac/og-image.png",
        width: 1200,
        height: 630,
        alt: "Aura Voždovac",
      },
    ],
  },
  authors: [{ name: "Onreman", url: "https://onreman.com" }],
};

export default function SrRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootShell lang="sr">{children}</RootShell>;
}
