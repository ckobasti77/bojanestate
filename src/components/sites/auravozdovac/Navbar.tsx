"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { dictionary } from "@/lib/aura/dictionary";
import { IMG, homeHref, navLinks, type Locale } from "@/lib/aura/nav";
import { btnPrimary } from "@/lib/aura/ui";
import { EnquireModal } from "./EnquireModal";
import { LangSwitcher } from "./LangSwitcher";
import { MobileDrawer } from "./MobileDrawer";

/**
 * Site bar (DESIGN.md › Site › Nav): glass graphite over every page, logo left, the five
 * links (current page marked), SR / EN and the one copper action; the drawer below lg.
 */
export function Navbar({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const d = dictionary[locale];

  useEffect(() => {
    if (menuOpen || modalOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [menuOpen, modalOpen]);

  return (
    <>
      <header data-site-header className="fixed inset-x-0 top-0 z-50 border-b border-aura-line bg-aura-glass backdrop-blur-[18px]">
        <div className="aura-container flex h-16 items-center justify-between gap-6 lg:h-18">
          <Link
            className="-ml-1 flex items-center rounded-aura-control p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus"
            href={homeHref(locale)}
          >
            <img src={`${IMG}/aura-logo.svg`} alt="Aura Logo" className="h-auto w-32 lg:w-36" />
          </Link>
          <nav aria-label={d.chrome.mainNav} className="hidden items-center gap-1 lg:flex">
            {navLinks.map((l) => {
              const link = locale === "en" ? l.en : l.sr;
              const current = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  aria-current={current ? "page" : undefined}
                  className={`relative rounded-aura-control px-3 py-2 text-aura-sm transition-colors duration-150 after:absolute after:inset-x-3 after:bottom-1 after:h-px after:origin-left after:bg-aura-accent after:transition-transform after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus ${
                    current
                      ? "text-aura-ink after:scale-x-100"
                      : "text-aura-ink-muted after:scale-x-0 hover:text-aura-ink hover:after:scale-x-100"
                  }`}
                  href={link.href}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <LangSwitcher locale={locale} pathname={pathname} />
            <button type="button" onClick={() => setModalOpen(true)} className={`${btnPrimary} min-h-10 px-5 text-aura-sm`}>
              {d.enquireForm.submit}
            </button>
          </div>
          <button
            type="button"
            className="-mr-2 grid size-11 place-items-center rounded-aura-control text-aura-ink transition-colors duration-150 hover:bg-aura-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus lg:hidden"
            aria-label={d.chrome.openMenu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </header>
      <MobileDrawer
        locale={locale}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onCta={() => setModalOpen(true)}
        breakpoint="lg"
      />
      <EnquireModal open={modalOpen} onClose={() => setModalOpen(false)} locale={locale} />
    </>
  );
}
