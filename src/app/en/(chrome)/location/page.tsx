import { LokacijaSections } from "@/components/sites/auravozdovac/sections/lokacija";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("location", "en");

export default function EnLocationPage() {
  return <LokacijaSections locale="en" />;
}