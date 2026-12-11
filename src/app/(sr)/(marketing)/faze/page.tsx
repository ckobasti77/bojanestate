import { FazeSections } from "@/components/sites/auravozdovac/sections/faze";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("phases", "sr");

export default function FazePage() {
  return <FazeSections locale="sr" />;
}