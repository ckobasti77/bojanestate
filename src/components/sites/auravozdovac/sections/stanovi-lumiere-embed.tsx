import Link from "next/link";
import type { Locale } from "@/lib/aura/nav";
import { WhatsAppFloat } from "../WhatsAppFloat";

const LUMIERE_ID = "7etfecp2vyOmpPuNDb8xUK";

/**
 * UNUSED — the original /stanovi page: a full-viewport iframe of the Onreman Lumiere
 * viewer, kept until the investor's own renders are confirmed for the native viewer
 * (sections/stanovi.tsx → viewer/StanoviViewer.tsx). The header it used was replaced by
 * the redesigned ViewerHeader, so this embed renders without one.
 */
export function StanoviLumiereEmbed({ locale }: { locale: Locale }) {
  const src =
    locale === "en"
      ? `https://lumiere.onreman.com/view/${LUMIERE_ID}`
      : `https://lumiere.onreman.com/view-sr/${LUMIERE_ID}`;
  const otherLocaleHref = locale === "en" ? "/stanovi" : "/en/apartments";
  const otherLang = locale === "en" ? "SR" : "EN";
  const floatBtn =
    "w-10 h-10 flex items-center justify-center bg-[#072d2c] border border-white/20 rounded-md text-white shadow-lg hover:text-[#C8956C] hover:border-[#C8956C] transition";

  return (
    <div
      className="flex flex-col bg-[#2c433d]"
      style={{ height: "100dvh", maxHeight: "100dvh", overflow: "hidden" }}
    >
      <main className="w-full relative" style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
        <iframe
          src={src}
          title="Aura Voždovac — 3D viewer"
          className="w-full h-full border-0"
        />
        <div className="hidden md:flex fixed bottom-6 right-6 z-[80] gap-3">
          <Link aria-label="Home" href={locale === "en" ? "/en" : "/"} className={floatBtn}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </svg>
          </Link>
          <Link
            href={otherLocaleHref}
            className={`${floatBtn} text-xs font-semibold tracking-widest`}
            aria-label={otherLang}
          >
            {otherLang}
          </Link>
        </div>
      </main>
      <WhatsAppFloat floating />
    </div>
  );
}