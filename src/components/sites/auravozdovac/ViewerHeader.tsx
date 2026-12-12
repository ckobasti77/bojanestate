"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { IMG, homeHref, switchPath, type Locale } from "@/lib/aura/nav";
import { MobileDrawer } from "./MobileDrawer";
import { WhatsAppFloat } from "./WhatsAppFloat";
import { ViewTools } from "./viewer/StageControls";
import { useViewer } from "./viewer/ViewerContext";

/** The Aura logo SVG has a 1080² canvas; this crops to the drawn mark. */
function Logo() {
  return (
    <svg viewBox="200 380 690 330" className="h-[36px] w-auto" role="img" aria-hidden="true">
      <image href={`${IMG}/aura-logo.svg`} width="1080" height="1080" />
    </svg>
  );
}

/**
 * Top bar of the apartment viewer (/stanovi, /en/apartments): logo, the viewer's own tools
 * (building / list, filters) centred on desktop, SR / EN (keeps the query string, so a
 * shared unit survives the switch), WhatsApp, the enquiry action and the site menu.
 * Like the source viewer, the site nav is not spread across the bar: it lives in the drawer.
 */
export function ViewerHeader({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const { t, openEnquiry, isDesktop } = useViewer();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const qs = search.toString();
  const langHref = (target: Locale) => `${switchPath(pathname, target)}${qs ? `?${qs}` : ""}`;

  return (
    <>
      <header data-site-header className="relative z-50 flex h-14 items-center gap-3 border-b border-aura-line bg-aura-paper px-3 lg:px-6">
        <Link href={homeHref(locale)} aria-label={t.header.home} className="-ml-1 flex min-h-[48px] shrink-0 items-center rounded-aura-control p-1 lg:min-h-0">
          <Logo />
        </Link>

        {isDesktop && (
          <div className="absolute left-1/2 -translate-x-1/2">
            <ViewTools />
          </div>
        )}

        <div className="ml-auto flex items-center lg:gap-2">
          <WhatsAppFloat bare className="size-[48px] lg:order-2 lg:size-11" />
          <div role="group" aria-label={t.header.language} className="flex items-center lg:order-1">
            {(["sr", "en"] as const).map((l) => (
              <Link
                key={l}
                href={langHref(l)}
                hrefLang={l}
                lang={l}
                aria-current={l === locale ? "true" : undefined}
                className={`grid h-[48px] min-w-[48px] place-items-center rounded-aura-control px-2 text-aura-label transition-colors lg:h-9 lg:min-w-9 lg:text-aura-sm duration-150 hover:bg-aura-raised ${
                  l === locale ? "font-semibold text-aura-ink underline decoration-aura-accent decoration-2 underline-offset-4" : "text-aura-ink-muted hover:text-aura-ink"
                }`}
              >
                {l.toUpperCase()}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => openEnquiry()}
            className="hidden h-10 items-center rounded-aura-control bg-aura-accent px-4 text-aura-sm font-semibold text-aura-on-accent transition-[background-color,transform] duration-150 hover:bg-aura-accent-hi active:scale-[0.98] lg:order-3 lg:flex"
          >
            {t.header.enquire}
          </button>
          <button
            type="button"
            aria-label={t.header.menu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
            className="grid size-[48px] place-items-center rounded-aura-control text-aura-ink transition-colors duration-150 hover:bg-aura-raised lg:order-4 lg:size-11"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </header>
      <MobileDrawer
        locale={locale}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onCta={() => {
          setMenuOpen(false);
          openEnquiry();
        }}
        breakpoint="none"
      />
    </>
  );
}
