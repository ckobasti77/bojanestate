import Script from "next/script";
import type { ReactNode } from "react";
import { auraFontVariables } from "@/lib/aura/fonts";
import "@/app/globals.css";

/**
 * The <html> shell shared by the root layouts (app/(sr) and app/en). Each root
 * layout passes its own `lang`, so the correct language is in the server HTML.
 */
export function RootShell({ lang, children }: { lang: "sr" | "en"; children: ReactNode }) {
  return (
    <html lang={lang} className={`${auraFontVariables} h-full antialiased`} suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element -- root layout shell, same as the former app/layout.tsx */}
      <head>
        {/* Marks that scripts run, before first paint, so scroll reveals can pre-hide (globals.css). */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        {/* Cloudflare Turnstile — same sitekey as the source site. The widget is
            rendered by the forms when available; submission is not gated on it
            in this clone (see docs/research/auravozdovac/page-brief.md). */}
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
