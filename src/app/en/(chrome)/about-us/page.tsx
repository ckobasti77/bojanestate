import { OnamaSections } from "@/components/sites/auravozdovac/sections/onama";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("about", "en");

export default function EnAboutUsPage() {
  return <OnamaSections locale="en" />;
}