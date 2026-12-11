"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { dictionary } from "@/lib/aura/dictionary";
import { IMG, homeHref, navLinks, type Locale } from "@/lib/aura/nav";
import { LangSwitcher } from "./LangSwitcher";

type MobileDrawerProps = {
  locale: Locale;
  open: boolean;
  onClose: () => void;
  /** Called when the drawer CTA is clicked — parent opens the enquire modal. */
  onCta: () => void;
  /** Breakpoint at which the drawer is hidden: main nav uses lg; the viewer keeps it at every width ("none"). */
  breakpoint: "lg" | "md" | "none";
  /** "viewer" restyles the drawer with aura-* tokens and sentence-case labels. */
  tone?: "site" | "viewer";
};

function sentenceCase(label: string): string {
  const lower = label.toLocaleLowerCase("sr-Latn");
  return lower.charAt(0).toLocaleUpperCase("sr-Latn") + lower.slice(1);
}

export function MobileDrawer({ locale, open, onClose, onCta, breakpoint, tone = "site" }: MobileDrawerProps) {
  const pathname = usePathname();
  const d = dictionary[locale];
  const hidden = breakpoint === "lg" ? "lg:hidden" : breakpoint === "md" ? "md:hidden" : "";
  const ariaOpen = locale === "en" ? "Open menu" : "Otvori meni";

  if (tone === "viewer") {
    return (
      <>
        <div
          className={`fixed inset-0 z-40 bg-aura-scrim transition-opacity duration-300 ${hidden} ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={onClose}
          aria-hidden="true"
        />
        <aside
          className={`fixed top-0 right-0 z-50 flex h-dvh w-[85%] max-w-sm flex-col bg-aura-surface font-aura-ui text-aura-ink transition-transform duration-300 ${hidden} ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
          aria-label={ariaOpen}
        >
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-aura-line px-6">
            <Link href={homeHref(locale)} onClick={onClose} className="flex items-center">
              <img src={`${IMG}/aura-logo.svg`} alt="Aura Logo" className="h-auto w-36" />
            </Link>
            <button
              onClick={onClose}
              className="flex size-11 items-center justify-center rounded-aura-control text-aura-ink transition-colors hover:text-aura-accent active:opacity-70"
              aria-label={d.enquireForm.close}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex flex-col overflow-y-auto">
            {navLinks.map((l) => {
              const link = locale === "en" ? l.en : l.sr;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={onClose}
                  className="flex min-h-12 items-center border-b border-aura-line px-6 py-3 text-aura-lg text-aura-ink transition-colors hover:text-aura-accent"
                >
                  {sentenceCase(link.label)}
                </Link>
              );
            })}
          </nav>
          <div className="px-6 py-4">
            <LangSwitcher locale={locale} pathname={pathname} />
          </div>
          <div className="mt-auto p-6">
            <button
              onClick={() => {
                onClose();
                onCta();
              }}
              className="min-h-12 w-full rounded-aura-control bg-aura-accent px-6 py-3 text-aura-md font-semibold text-aura-on-accent transition-colors hover:bg-aura-accent-hi"
            >
              {sentenceCase(d.enquireForm.submit)}
            </button>
          </div>
        </aside>
      </>
    );
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 ${hidden} ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed top-0 right-0 z-50 flex h-dvh w-[85%] max-w-sm flex-col bg-[#072d2c] transition-transform duration-300 ${hidden} ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label={ariaOpen}
      >
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-6">
          <Link href={homeHref(locale)} onClick={onClose} className="flex items-center">
            <img src={`${IMG}/aura-logo.svg`} alt="Aura Logo" className="w-36 h-auto" />
          </Link>
          <button
            onClick={onClose}
            className="text-white hover:opacity-60 text-2xl leading-none"
            aria-label={d.enquireForm.close}
          >
            ✕
          </button>
        </div>
        <nav className="flex flex-col overflow-y-auto">
          {navLinks.map((l) => {
            const link = locale === "en" ? l.en : l.sr;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className="border-b border-white/10 px-6 py-4 text-lg uppercase tracking-widest text-white transition-colors hover:text-[#C8956C]"
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-6 py-4">
          <LangSwitcher locale={locale} pathname={pathname} />
        </div>
        <div className="mt-auto p-6">
          <button
            onClick={() => {
              onClose();
              onCta();
            }}
            className="w-full bg-[#C8956C] px-6 py-3 text-xs font-semibold uppercase tracking-widest text-[#1A0A00] transition hover:bg-[#b8845c] hover:text-white"
          >
            {d.enquireForm.submit}
          </button>
        </div>
      </aside>
    </>
  );
}