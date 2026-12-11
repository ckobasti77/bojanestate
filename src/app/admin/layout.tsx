import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { ConvexAuthNextjsServerProvider } from "@/lib/convexAuth";

export const metadata: Metadata = {
  title: { default: "Aura CRM", template: "%s · Aura CRM" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

/** Private admin CRM. Outside the marketing layouts; the Convex client lives only here. */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-aura-paper font-aura-ui text-aura-ink">
      <Suspense>
        <ConvexAuthNextjsServerProvider>{children}</ConvexAuthNextjsServerProvider>
      </Suspense>
    </div>
  );
}
