import { KontaktSections } from "@/components/sites/auravozdovac/sections/kontakt";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("contact", "en");

export default function EnContactPage() {
  return <KontaktSections locale="en" />;
}