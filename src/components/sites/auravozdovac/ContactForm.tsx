"use client";

import { useId, useState, type FormEvent } from "react";
import { dictionary } from "@/lib/aura/dictionary";
import type { Locale } from "@/lib/aura/nav";
import { btnPrimary, btnSecondary, h3 } from "@/lib/aura/ui";
import { checkboxClass, fieldLabelClass, inputClass } from "./formStyles";
import { Honeypot } from "./Honeypot";
import { Reveal } from "./Reveal";

/**
 * Contact-page form (simpleContact) — field names match the source
 * (customerFirstName, customerLastName, customerPrimaryEmail, customerPhone,
 * content). The source uses react-international-phone for the phone field;
 * this clone uses a plain tel input with the same styling (disclosed in
 * page-brief.md). Submits to /api/contact, which stores the lead in the Convex CRM
 * (see /admin). Adds a honeypot field and the page path; UX is unchanged.
 */
export function ContactForm({ locale }: { locale: Locale }) {
  const d = dictionary[locale].simpleContact;
  const ids = useId();
  const [fields, setFields] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    message: "",
    consent1: false,
    consent2: false,
  });
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^\+?[\d\s()-]{6,}$/.test(fields.phone.trim())) {
      setError(d.messages.phoneRequired);
      return;
    }
    if (!fields.consent1) {
      setError(d.messages.consentRequired);
      return;
    }
    setError("");
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "contact",
          customerFirstName: fields.firstName,
          customerLastName: fields.lastName,
          customerPrimaryEmail: fields.email,
          customerPhone: fields.phone,
          content: fields.message,
          contactConsent: fields.consent1,
          marketingConsent: fields.consent2,
          locale,
          page: window.location.pathname,
          website,
        }),
      });
      if (!res.ok) throw new Error("request failed");
      setFields({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        message: "",
        consent1: false,
        consent2: false,
      });
      setStatus("success");
    } catch {
      setStatus("idle");
      setError(d.messages.genericError);
    }
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-start gap-6 py-4">
        <p role="status" aria-live="polite" className={h3}>
          {d.messages.success}
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className={btnSecondary}
        >
          {locale === "en" ? "Send another message" : "Pošalji novu poruku"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative flex flex-col gap-5">
      <Honeypot value={website} onChange={setWebsite} />
      <Reveal stagger y={12} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor={`${ids}-first`} className={fieldLabelClass}>
              {d.placeholders.firstName}
            </label>
            <input
              id={`${ids}-first`}
              required
              name="customerFirstName"
              autoComplete="given-name"
              value={fields.firstName}
              onChange={(e) =>
                setFields({ ...fields, firstName: e.target.value })
              }
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={`${ids}-last`} className={fieldLabelClass}>
              {d.placeholders.lastName}
            </label>
            <input
              id={`${ids}-last`}
              required
              name="customerLastName"
              autoComplete="family-name"
              value={fields.lastName}
              onChange={(e) =>
                setFields({ ...fields, lastName: e.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${ids}-email`} className={fieldLabelClass}>
            {d.placeholders.email}
          </label>
          <input
            id={`${ids}-email`}
            required
            type="email"
            name="customerPrimaryEmail"
            autoComplete="email"
            value={fields.email}
            onChange={(e) => setFields({ ...fields, email: e.target.value })}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${ids}-phone`} className={fieldLabelClass}>
            {dictionary[locale].kontakt.phone}
          </label>
          <input
            id={`${ids}-phone`}
            required
            type="tel"
            name="customerPhone"
            autoComplete="tel"
            placeholder="+381"
            value={fields.phone}
            onChange={(e) => setFields({ ...fields, phone: e.target.value })}
            className={`${inputClass} num`}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${ids}-message`} className={fieldLabelClass}>
            {d.placeholders.message}
          </label>
          <textarea
            id={`${ids}-message`}
            required
            name="content"
            value={fields.message}
            onChange={(e) => setFields({ ...fields, message: e.target.value })}
            className={`${inputClass} h-32 resize-y`}
          />
        </div>
        <div>
          <label className="flex items-start gap-3 text-aura-sm leading-relaxed text-aura-ink-muted">
            <input
              type="checkbox"
              checked={fields.consent1}
              onChange={(e) =>
                setFields({ ...fields, consent1: e.target.checked })
              }
              className={checkboxClass}
            />
            <span>{d.consent1}</span>
          </label>
        </div>
        <div>
          <label className="flex items-start gap-3 text-aura-sm leading-relaxed text-aura-ink-muted">
            <input
              type="checkbox"
              checked={fields.consent2}
              onChange={(e) =>
                setFields({ ...fields, consent2: e.target.checked })
              }
              className={checkboxClass}
            />
            <span>{d.consent2}</span>
          </label>
        </div>
        {/* Source markup keeps an empty div here (its Turnstile widget container).
          The source sitekey is domain-locked, so rendering it off-domain shows a
          Cloudflare error box — the clone keeps the empty container instead. */}
        <div aria-hidden="true" />
        <div>
          <button
            type="submit"
            disabled={status === "sending"}
            className={`${btnPrimary} w-full sm:w-auto sm:self-start`}
          >
            {status === "sending" ? d.submitting : d.submit}
          </button>
        </div>
      </Reveal>
      {error && (
        <p
          role="alert"
          aria-live="assertive"
          className="text-aura-sm text-aura-danger"
        >
          {error}
        </p>
      )}
    </form>
  );
}
