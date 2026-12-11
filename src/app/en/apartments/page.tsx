import { Suspense } from "react";
import { HtmlLang } from "@/components/sites/auravozdovac/HtmlLang";
import { StanoviViewer } from "@/components/sites/auravozdovac/sections/stanovi";
import { ViewerFallback } from "@/components/sites/auravozdovac/viewer/ViewerFallback";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("apartments", "en");

export default function EnApartmentsPage() {
  return (
    <>
      <HtmlLang lang="en" />
      <Suspense fallback={<ViewerFallback locale="en" />}>
        <StanoviViewer locale="en" />
      </Suspense>
    </>
  );
}
