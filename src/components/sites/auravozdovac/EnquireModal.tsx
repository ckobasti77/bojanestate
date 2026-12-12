"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { dictionary } from "@/lib/aura/dictionary";
import type { Locale } from "@/lib/aura/nav";
import { btnPrimary, h3 } from "@/lib/aura/ui";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { UI_MOTION } from "@/lib/aura/motion";
import { prefersReducedMotion } from "@/lib/aura/text-reveal";
import { cn } from "@/lib/utils";
import { checkboxClass, fieldLabelClass, inputClass } from "./formStyles";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { useWordReplay } from "@/hooks/useWordReplay";
import { Honeypot } from "./Honeypot";

type EnquireModalProps = {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  /** Unit id (e.g. "A-405") — when set, the interest note names this unit. */
  apartment?: string;
  /** Viewer unit id (e.g. "A1-500"); takes precedence over `apartment` and pre-checks the note. */
  unitId?: string;
};

/**
 * "Registrujte se" right-side sheet with the interest form (pages and the viewer share it):
 * full width on mobile, 30rem on sm+, graphite surface. Shows the success message in place.
 * Submits to /api/contact (Convex CRM, see /admin) with the unit id when the interest box is
 * checked, an optional phone, the page path and a honeypot.
 */
export function EnquireModal({ open, onClose, locale, apartment, unitId }: EnquireModalProps) {
  const unitLabel = unitId ?? apartment;
  const d = dictionary[locale].enquireForm;
  const ids = useId();
  const [fields, setFields] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    note: false,
    consent: false,
  });
  const [status, setStatus] = useState<"idle" | "sending" | "success">("idle");
  const [error, setError] = useState("");
  const [website, setWebsite] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  useDialogFocus(open, onClose, dialogRef, closeRef);
  // Heading, intro and the success line arrive word by word on every open (never the fields).
  useWordReplay(dialogRef, {
    active: open,
    deps: [status === "success"],
    preset: "auto",
    selector: "[data-modal-copy]",
  });

  // Open / close: the sheet slides in from the right (full width on phones), scrim fades in step.
  // The CSS state is closed (`invisible`); visibility flips on before the open tween and off after
  // the close tween, and `overwrite` keeps a fast open -> close -> open from sticking half-way.
  useGSAP(
    () => {
      const dialog = dialogRef.current;
      const scrim = scrimRef.current;
      if (!dialog || !scrim) return;
      const wasShown = dialog.style.visibility === "visible";
      const reduced = prefersReducedMotion();

      if (open) {
        dialog.inert = false;
        gsap.set([dialog, scrim], { visibility: "visible" });
        if (reduced) {
          gsap.killTweensOf([dialog, scrim]);
          gsap.set(dialog, { xPercent: 0 });
          gsap.set(scrim, { opacity: 1 });
          return;
        }
        gsap.to(dialog, { xPercent: 0, ...UI_MOTION.panelIn, overwrite: true });
        gsap.to(scrim, { opacity: 1, duration: UI_MOTION.panelIn.duration, ease: "power1.out", overwrite: true });
        return;
      }

      const hide = () => {
        gsap.set([dialog, scrim], { visibility: "hidden" });
        dialog.inert = true;
      };
      if (!wasShown || reduced) {
        gsap.killTweensOf([dialog, scrim]);
        gsap.set(dialog, { xPercent: 100 });
        gsap.set(scrim, { opacity: 0 });
        hide();
        return;
      }
      gsap.to(dialog, { xPercent: 100, ...UI_MOTION.panelOut, overwrite: true, onComplete: hide });
      gsap.to(scrim, { opacity: 0, duration: UI_MOTION.panelOut.duration, ease: "power1.in", overwrite: true });
    },
    { dependencies: [open] },
  );

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on (re)open so a second enquiry is possible
    setStatus("idle");
    setError("");
    if (unitId) setFields((f) => ({ ...f, note: true }));
  }, [open, unitId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fields.consent) {
      setError(d.errors.consentRequired);
      return;
    }
    if (fields.phone.trim() && !/^\+?[\d\s()./-]{6,}$/.test(fields.phone.trim())) {
      setError(dictionary[locale].simpleContact.messages.phoneRequired);
      return;
    }
    setError("");
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "enquire",
          ...fields,
          unitId,
          locale,
          page: window.location.pathname,
          website,
        }),
      });
      if (!res.ok) throw new Error("request failed");
      setStatus("success");
    } catch {
      setStatus("idle");
      setError(d.errors.generic);
    }
  }

  return (
    <>
      <div
        ref={scrimRef}
        className="invisible fixed inset-0 z-[80] bg-aura-scrim opacity-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="invisible fixed top-0 right-0 z-[90] h-dvh w-full overflow-y-auto border-l border-aura-line bg-aura-surface font-aura-ui text-aura-ink sm:w-120"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={d.title}
        data-open={open ? "true" : "false"}
      >
        <div className="flex h-16 items-center justify-end border-b border-aura-line px-4">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid size-12 place-items-center rounded-aura-control text-aura-ink-muted transition-[background-color,color,transform] duration-150 hover:bg-aura-surface-2 hover:text-aura-ink active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus lg:size-11"
            aria-label={d.close}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="px-6 pt-8 pb-10">
          {status === "success" ? (
            <div role="status">
              <p data-modal-copy className={`${h3} mb-3`}>{d.successMessage}</p>
              <button type="button" onClick={onClose} className={cn(btnPrimary, "mt-6 min-h-12 w-full lg:min-h-11")}>
                {d.close}
              </button>
            </div>
          ) : (
            <>
              <h2 data-modal-copy className={`${h3} mb-3`}>{d.title}</h2>
              <p data-modal-copy className="mb-8 text-aura-md leading-relaxed text-aura-ink-muted">{d.intro}</p>
              <form onSubmit={handleSubmit} className="relative flex flex-col gap-5">
                <Honeypot value={website} onChange={setWebsite} />
                <label className="flex min-h-12 items-center gap-3 text-aura-md text-aura-ink lg:min-h-0 lg:items-start">
                  <input
                    type="checkbox"
                    checked={fields.note}
                    onChange={(e) => setFields({ ...fields, note: e.target.checked })}
                    className={checkboxClass}
                  />
                  <span>
                    {unitLabel
                      ? d.noteWithApartment.replace("{apartment}", unitLabel)
                      : d.noteDefault}
                  </span>
                </label>
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${ids}-first`} className={cn(fieldLabelClass, "text-aura-label lg:text-aura-sm")}>
                    {d.placeholders.firstName}
                  </label>
                  <input
                    id={`${ids}-first`}
                    required
                    name="firstName"
                    autoComplete="given-name"
                    value={fields.firstName}
                    onChange={(e) => setFields({ ...fields, firstName: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${ids}-last`} className={cn(fieldLabelClass, "text-aura-label lg:text-aura-sm")}>
                    {d.placeholders.lastName}
                  </label>
                  <input
                    id={`${ids}-last`}
                    required
                    name="lastName"
                    autoComplete="family-name"
                    value={fields.lastName}
                    onChange={(e) => setFields({ ...fields, lastName: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${ids}-email`} className={cn(fieldLabelClass, "text-aura-label lg:text-aura-sm")}>
                    {d.placeholders.email}
                  </label>
                  <input
                    id={`${ids}-email`}
                    required
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={fields.email}
                    onChange={(e) => setFields({ ...fields, email: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${ids}-phone`} className={cn(fieldLabelClass, "text-aura-label lg:text-aura-sm")}>
                    {d.placeholders.phone}
                  </label>
                  <input
                    id={`${ids}-phone`}
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="+381"
                    value={fields.phone}
                    onChange={(e) => setFields({ ...fields, phone: e.target.value })}
                    className={`${inputClass} num`}
                  />
                </div>
                <label className="flex min-h-12 items-center gap-3 text-aura-label leading-relaxed text-aura-ink-muted lg:min-h-0 lg:items-start lg:text-aura-sm">
                  <input
                    type="checkbox"
                    checked={fields.consent}
                    onChange={(e) => setFields({ ...fields, consent: e.target.checked })}
                    className={checkboxClass}
                  />
                  <span>{d.consent}</span>
                </label>
                {/* Empty Turnstile container, as in the source SSR markup — the
                    domain-locked sitekey would render an error box off-domain. */}
                <div aria-hidden="true" />
                {error && (
                  <p role="alert" className="text-aura-label text-aura-danger lg:text-aura-sm">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={status === "sending"} className={cn(btnPrimary, "min-h-12 w-full lg:min-h-11")}>
                  {status === "sending" ? d.submitting : d.submit}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </>
  );
}
