import { HomeSections } from "@/components/sites/auravozdovac/sections/home";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("home", "sr");

export default function HomePage() {
  return <HomeSections locale="sr" />;
}