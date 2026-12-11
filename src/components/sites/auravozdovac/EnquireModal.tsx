"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { dictionary } from "@/lib/aura/dictionary";
import type { Locale } from "@/lib/aura/nav";

type EnquireModalProps = {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  /** Unit id (e.g. "A-405") — when set, the interest note names this unit. */
  apartment?: string;
  /** Viewer unit id (e.g. "A1-500"); takes precedence over `apartment` and pre-checks the note. */
  unitId?: string;
  /** "site" = original green-texture drawer; "viewer" = graphite/copper viewer skin. */
  tone?: "site" | "viewer";
};

/** "REGISTRUJTE SE" -> "Registrujte se" */
function sentenceCase(s: string): string {
  const lower = s.toLocaleLowerCase("sr-Latn");
  return lower.charAt(0).toLocaleUpperCase("sr-Latn") + lower.slice(1);
}

/**
 * "Registrujte se" right-side drawer with the interest form — structure and
 * classes ported from the source's enquireForm modal (full-width on mobile,
 * 30rem panel on sm+, green-texture background, ✕ header row).
 * The source redirects to /hvala on success; this clone shows the success
 * message in place (the /hvala route serves the homepage shell upstream).
 */
export function EnquireModal({ open, onClose, locale, apartment, unitId, tone = "site" }: EnquireModalProps) {
  const viewer = tone === "viewer";
  const unitLabel = unitId ?? apartment;
  const d = dictionary[locale].enquireForm;
  const [fields, setFields] = useState({
    firstName: "",
    lastName: "",
    email: "",
    note: false,
    consent: false,
  });
  const [status, setStatus] = useState<"idle" | "sending" | "success">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on (re)open so a second enquiry is possible
    setStatus("idle");
    setError("");
    if (unitId) setFields((f) => ({ ...f, note: true }));
  }, [open, unitId]);

  const inputClass = viewer
    ? "w-full bg-aura-surface-2 px-4 py-3 text-aura-md text-aura-ink border border-aura-line-strong rounded-aura-control placeholder:text-aura-ink-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-accent"
    : "w-full bg-white px-4 py-3 text-black border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7c7c50]";
  const viewerButton =
    "w-full h-11 rounded-aura-control bg-aura-accent text-aura-on-accent font-semibold hover:bg-aura-accent-hi active:scale-[0.98] transition-[background-color,transform] duration-150 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-accent";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fields.consent) {
      setError(d.errors.consentRequired);
      return;
    }
    setError("");
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "enquire", ...fields, locale }),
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
        className={`fixed inset-0 ${viewer ? "bg-aura-scrim" : "bg-black/50"} z-[10000] transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-120 ${
          viewer
            ? "bg-aura-surface text-aura-ink border-l border-aura-line font-aura-ui"
            : "bg-[url('/sites/auravozdovac/images/green-texture.jpg')] bg-cover bg-center bg-repeat"
        } z-[10001] overflow-y-auto md:min-h-screen transition-transform duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={viewer ? sentenceCase(d.title) : d.title}
      >
        <div
          className={`flex items-center justify-end px-6 py-4 border-b ${
            viewer ? "border-aura-line" : "border-white/80"
          }`}
        >
          <button
            onClick={onClose}
            className={
              viewer
                ? "flex size-11 items-center justify-center rounded-aura-control text-aura-ink-muted hover:bg-aura-surface-2 hover:text-aura-ink active:scale-95 transition-[background-color,color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-accent"
                : "text-white hover:opacity-60 text-2xl"
            }
            aria-label={d.close}
          >
            {viewer ? <X className="size-5" aria-hidden="true" /> : "✕"}
          </button>
        </div>
        <div className="p-6">
          {status === "success" ? (
            <div className={viewer ? "text-aura-ink" : "text-white"}>
              <p className={`mb-6 leading-relaxed ${viewer ? "text-aura-md" : ""}`}>{d.successMessage}</p>
              <button
                onClick={onClose}
                className={viewer ? viewerButton : "w-full bg-white text-[#00162f] py-3 tracking-widest"}
              >
                {d.close}
              </button>
            </div>
          ) : (
            <>
              <h2
                className={
                  viewer
                    ? "text-aura-ink font-aura-display text-aura-2xl mb-3"
                    : "text-white text-xl font-bold tracking-[2px] uppercase mb-3"
                }
              >
                {viewer ? sentenceCase(d.title) : d.title}
              </h2>
              <p
                className={
                  viewer
                    ? "text-aura-ink-muted text-aura-md leading-relaxed mb-6"
                    : "text-white/80 text-sm leading-relaxed mb-6"
                }
              >
                {d.intro}
              </p>
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <label className={`${viewer ? "text-aura-ink text-aura-md" : "text-white text-sm"} flex gap-2 items-start`}>
                  <input
                    type="checkbox"
                    checked={fields.note}
                    onChange={(e) => setFields({ ...fields, note: e.target.checked })}
                    className="mt-1 shrink-0"
                  />
                  <span>
                    {unitLabel
                      ? d.noteWithApartment.replace("{apartment}", unitLabel)
                      : d.noteDefault}
                  </span>
                </label>
                <input
                  required
                  name="firstName"
                  placeholder={d.placeholders.firstName}
                  value={fields.firstName}
                  onChange={(e) => setFields({ ...fields, firstName: e.target.value })}
                  className={inputClass}
                />
                <input
                  required
                  name="lastName"
                  placeholder={d.placeholders.lastName}
                  value={fields.lastName}
                  onChange={(e) => setFields({ ...fields, lastName: e.target.value })}
                  className={inputClass}
                />
                <input
                  required
                  type="email"
                  name="email"
                  placeholder={d.placeholders.email}
                  value={fields.email}
                  onChange={(e) => setFields({ ...fields, email: e.target.value })}
                  className={inputClass}
                />
                <label className={`${viewer ? "text-aura-ink text-aura-md" : "text-white text-sm"} flex gap-2 items-start`}>
                  <input
                    type="checkbox"
                    checked={fields.consent}
                    onChange={(e) => setFields({ ...fields, consent: e.target.checked })}
                    className="mt-1 shrink-0"
                  />
                  <span>{d.consent}</span>
                </label>
                {/* Empty Turnstile container, as in the source SSR markup — the
                    domain-locked sitekey would render an error box off-domain. */}
                <div aria-hidden="true" />
                {error && <p className={viewer ? "text-aura-danger text-aura-sm" : "text-red-300 text-sm"}>{error}</p>}
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className={
                    viewer
                      ? viewerButton
                      : "w-full bg-white text-[#00162f] py-3 tracking-widest disabled:opacity-50"
                  }
                >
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