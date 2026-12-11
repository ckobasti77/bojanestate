import { LokacijaSections } from "@/components/sites/auravozdovac/sections/lokacija";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("location", "sr");

export default function LokacijaPage() {
  return <LokacijaSections locale="sr" />;
}