import Script from "next/script";
import type { ReactNode } from "react";
import { auraFontVariables } from "@/lib/aura/fonts";
import { TEXT_REVEAL_ARM_SCRIPT, buildTextRevealCss } from "@/lib/aura/motion";
import { TextRevealGlobal } from "./TextRevealGlobal";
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
        {/* Site-wide motion, armed before the copy below parses: the generated stylesheet hides
            revealable copy, the script adds html.js and arms <html> (only when motion is allowed,
            with a watchdog that shows everything if the controller never mounts). Both read the
            same selectors in src/lib/aura/motion.ts; the controller is TextRevealGlobal. */}
        <style dangerouslySetInnerHTML={{ __html: buildTextRevealCss() }} />
        <script dangerouslySetInnerHTML={{ __html: TEXT_REVEAL_ARM_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <TextRevealGlobal />
        {children}
        {/* Cloudflare Turnstile — same sitekey as the source site. The widget is
            rendered by the forms when available; submission is not gated on it
            in this clone (see docs/research/auravozdovac/page-brief.md). */}
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
