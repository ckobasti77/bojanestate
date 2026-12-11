import { Suspense } from "react";
import { StanoviViewer } from "@/components/sites/auravozdovac/sections/stanovi";
import { ViewerFallback } from "@/components/sites/auravozdovac/viewer/ViewerFallback";
import type { Metadata, Viewport } from "next";
import { pageMetadata } from "@/lib/aura/seo";

export const metadata: Metadata = pageMetadata("apartments", "sr");

/** The viewer is full-screen: draw under the notch / home indicator and pad with safe-area insets. */
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#1D1B18" };

export default function StanoviPage() {
  // The viewer reads ?strana / ?stan / filters with useSearchParams, so it renders on the
  // client inside this boundary; the fallback is the prerendered shell.
  return (
    <Suspense fallback={<ViewerFallback locale="sr" />}>
      <StanoviViewer locale="sr" />
    </Suspense>
  );
}
