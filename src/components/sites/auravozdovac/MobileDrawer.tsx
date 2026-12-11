"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { dictionary } from "@/lib/aura/dictionary";
import { IMG, homeHref, navLinks, type Locale } from "@/lib/aura/nav";
import { btnPrimary } from "@/lib/aura/ui";
import { cn } from "@/lib/utils";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { LangSwitcher } from "./LangSwitcher";

type MobileDrawerProps = {
  locale: Locale;
  open: boolean;
  onClose: () => void;
  /** Called when the drawer CTA is clicked — parent opens the enquire modal. */
  onCta: () => void;
  /** Breakpoint at which the drawer is hidden: main nav uses lg; the viewer keeps it at every width ("none"). */
  breakpoint: "lg" | "md" | "none";
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus";

/** Site menu drawer (pages below lg, the viewer at every width): graphite surface, sentence-case links. */
export function MobileDrawer({ locale, open, onClose, onCta, breakpoint }: MobileDrawerProps) {
  const pathname = usePathname();
  const d = dictionary[locale];
  const hidden = breakpoint === "lg" ? "lg:hidden" : breakpoint === "md" ? "md:hidden" : "";
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(open, onClose, panelRef, closeRef);

  return (
    <>
      <div
        className={`fixed inset-0 z-[60] bg-aura-scrim transition-opacity duration-300 ${hidden} ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        ref={panelRef}
        className={`fixed top-0 right-0 z-[70] flex h-dvh w-[85%] max-w-sm flex-col border-l border-aura-line bg-aura-surface font-aura-ui text-aura-ink transition-transform duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${hidden} ${
          open ? "translate-x-0" : "invisible translate-x-full"
        }`}
        aria-label={d.chrome.openMenu}
        aria-hidden={!open}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-aura-line px-5">
          <Link href={homeHref(locale)} onClick={onClose} className={`-ml-1 flex items-center rounded-aura-control p-1 ${focus}`}>
            <img src={`${IMG}/aura-logo.svg`} alt="Aura Logo" className="h-auto w-32" />
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className={`-mr-2 grid size-12 place-items-center rounded-aura-control text-aura-ink-muted transition-colors duration-150 hover:bg-aura-surface-2 hover:text-aura-ink active:opacity-70 lg:size-11 ${focus}`}
            aria-label={d.enquireForm.close}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav aria-label={d.chrome.mainNav} className="flex flex-col overflow-y-auto py-2">
          {navLinks.map((l) => {
            const link = locale === "en" ? l.en : l.sr;
            const current = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-14 items-center gap-3 border-b border-aura-line px-5 font-aura-display text-aura-2xl font-semibold transition-colors duration-150 hover:text-aura-ink ${focus} ${
                  current ? "text-aura-ink" : "text-aura-ink-muted"
                }`}
              >
                {current ? <span aria-hidden="true" className="h-px w-4 bg-aura-accent" /> : null}
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-4 py-4">
          <LangSwitcher locale={locale} pathname={pathname} />
        </div>
        <div className="mt-auto border-t border-aura-line p-5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onCta();
            }}
            className={cn(btnPrimary, "min-h-12 w-full lg:min-h-11")}
          >
            {d.enquireForm.submit}
          </button>
        </div>
      </aside>
    </>
  );
}
