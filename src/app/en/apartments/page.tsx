import { Suspense } from "react";
import { StanoviViewer } from "@/components/sites/auravozdovac/sections/stanovi";
import { ViewerFallback } from "@/components/sites/auravozdovac/viewer/ViewerFallback";
import type { Metadata, Viewport } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("apartments", "en");

/** The viewer is full-screen: draw under the notch / home indicator and pad with safe-area insets. */
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#1D1B18" };

export default function EnApartmentsPage() {
  return (
    <>
      <Suspense fallback={<ViewerFallback locale="en" />}>
        <StanoviViewer locale="en" />
      </Suspense>
    </>
  );
}
