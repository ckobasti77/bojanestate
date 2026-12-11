import type { Metadata } from "next";
import { RootShell } from "@/components/sites/auravozdovac/RootShell";

export const metadata: Metadata = {
  metadataBase: new URL("https://auravozdovac.rs"),
  authors: [{ name: "Onreman", url: "https://onreman.com" }],
};

export default function EnRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootShell lang="en">{children}</RootShell>;
}
