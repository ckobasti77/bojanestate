import { OnamaSections } from "@/components/sites/auravozdovac/sections/onama";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("about", "sr");

export default function OnamaPage() {
  return <OnamaSections locale="sr" />;
}