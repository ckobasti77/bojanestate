"use client";

import { useMutation } from "convex/react";
import { useEffect, useId, useState } from "react";
import { CalendarClock, Mail, MessageCircle, Phone, PhoneCall } from "lucide-react";
import { api } from "@convex/_generated/api";
import {
  errorMessage,
  formatDateTime,
  INTERACTION_LABEL,
  INTERACTION_TYPES,
  mailHref,
  telHref,
  whatsAppHref,
  type Interaction,
  type Lead,
} from "@/lib/admin/labels";
import { Panel } from "../motion";
import { adminBtn, adminCard, adminInput, adminSelect, adminTextarea, Chip, Field } from "../ui";

const pad = (n: number) => String(n).padStart(2, "0");
function toLocalInput(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function atTen(daysAhead: number): number {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(10, 0, 0, 0);
  return d.getTime();
}

function ContactButton({
  href,
  disabled,
  disabledTitle,
  external,
  icon,
  children,
}: {
  href?: string;
  disabled: boolean;
  disabledTitle: string;
  external?: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  if (disabled || !href) {
    return (
      <button type="button" disabled title={disabledTitle} className={adminBtn.secondary}>
        {icon}
        {children}
      </button>
    );
  }
  return (
    <a
      href={href}
      className={adminBtn.secondary}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {icon}
      {children}
    </a>
  );
}

export function QuickActions({ lead }: { lead: Lead }) {
  const uid = useId();
  const logInteraction = useMutation(api.leads.logInteraction);
  const setFollowUp = useMutation(api.leads.setFollowUp);

  const [now, setNow] = useState(() => new Date().getTime());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date().getTime()), 60000);
    return () => clearInterval(t);
  }, []);

  const [logOpen, setLogOpen] = useState(false);
  const [kind, setKind] = useState<Interaction>("call");
  const [summary, setSummary] = useState("");
  const [logBusy, setLogBusy] = useState(false);
  const [logError, setLogError] = useState<string | null>(null);

  const [fuValue, setFuValue] = useState(lead.nextFollowUpAt ? toLocalInput(lead.nextFollowUpAt) : "");
  const [fuSynced, setFuSynced] = useState(lead.nextFollowUpAt);
  const [fuBusy, setFuBusy] = useState(false);
  const [fuError, setFuError] = useState<string | null>(null);

  // Keep the input in step with live changes (e.g. set elsewhere).
  if (fuSynced !== lead.nextFollowUpAt) {
    setFuSynced(lead.nextFollowUpAt);
    setFuValue(lead.nextFollowUpAt ? toLocalInput(lead.nextFollowUpAt) : "");
  }

  async function submitLog(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.trim()) return;
    setLogBusy(true);
    setLogError(null);
    try {
      await logInteraction({ id: lead._id, kind, summary: summary.trim() });
      setSummary("");
      setLogOpen(false);
    } catch (err) {
      setLogError(errorMessage(err));
    } finally {
      setLogBusy(false);
    }
  }

  async function saveFollowUp(at: number | null) {
    setFuBusy(true);
    setFuError(null);
    try {
      await setFollowUp({ id: lead._id, at });
    } catch (err) {
      setFuError(errorMessage(err));
    } finally {
      setFuBusy(false);
    }
  }

  const overdue = lead.nextFollowUpAt !== undefined && lead.nextFollowUpAt < now;
  const fuMs = fuValue ? new Date(fuValue).getTime() : NaN;

  return (
    <Panel className={`${adminCard} flex flex-col gap-4 p-4`} aria-label="Brze akcije">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <ContactButton
          href={lead.phone ? telHref(lead.phone) : undefined}
          disabled={!lead.phone}
          disabledTitle="Nema broja telefona"
          icon={<Phone className="size-4" aria-hidden="true" />}
        >
          Pozovi
        </ContactButton>
        <ContactButton
          href={lead.email ? mailHref(lead.email) : undefined}
          disabled={!lead.email}
          disabledTitle="Nema email adrese"
          icon={<Mail className="size-4" aria-hidden="true" />}
        >
          Email
        </ContactButton>
        <ContactButton
          href={lead.phone ? whatsAppHref(lead.phone) : undefined}
          disabled={!lead.phone}
          disabledTitle="Nema broja telefona"
          external
          icon={<MessageCircle className="size-4" aria-hidden="true" />}
        >
          WhatsApp
        </ContactButton>
        <button
          type="button"
          className={adminBtn.secondary}
          aria-expanded={logOpen}
          onClick={() => setLogOpen((o) => !o)}
        >
          <PhoneCall className="size-4" aria-hidden="true" />
          Zabeleži poziv
        </button>
      </div>

      {logOpen ? (
        <form onSubmit={submitLog} className="flex flex-col gap-3 rounded-aura-control border border-aura-line bg-aura-surface-2 p-3">
          <Field label="Vrsta kontakta" htmlFor={`${uid}-k`} className="sm:max-w-48">
            <select id={`${uid}-k`} className={adminSelect} value={kind} onChange={(e) => setKind(e.target.value as Interaction)}>
              {INTERACTION_TYPES.map((k) => (
                <option key={k} value={k}>
                  {INTERACTION_LABEL[k]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Opis" htmlFor={`${uid}-s`} error={logError}>
            <textarea
              id={`${uid}-s`}
              className={adminTextarea}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={2000}
              required
            />
          </Field>
          <div className="flex gap-2">
            <button type="submit" className={adminBtn.primary} disabled={logBusy || !summary.trim()}>
              Sačuvaj
            </button>
            <button type="button" className={adminBtn.secondary} disabled={logBusy} onClick={() => setLogOpen(false)}>
              Otkaži
            </button>
          </div>
        </form>
      ) : null}

      <div className="flex flex-col gap-3 border-t border-aura-line pt-4">
        <div className="flex flex-wrap items-center gap-2 text-aura-sm" data-reveal="off">
          <CalendarClock className="size-4 text-aura-ink-muted" aria-hidden="true" />
          <span className="font-medium text-aura-ink">Follow-up:</span>
          {lead.nextFollowUpAt !== undefined ? (
            <>
              <span className="num text-aura-ink">{formatDateTime(lead.nextFollowUpAt)}</span>
              {overdue ? <Chip className="border-aura-danger/60 text-aura-danger">kasni</Chip> : null}
            </>
          ) : (
            <span className="text-aura-ink-muted">nije zakazan</span>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Datum i vreme" htmlFor={`${uid}-f`} className="w-full sm:w-auto">
            <input
              id={`${uid}-f`}
              type="datetime-local"
              className={`${adminInput} num sm:w-56`}
              value={fuValue}
              onChange={(e) => setFuValue(e.target.value)}
            />
          </Field>
          <button
            type="button"
            className={adminBtn.primary}
            disabled={fuBusy || Number.isNaN(fuMs)}
            onClick={() => void saveFollowUp(fuMs)}
          >
            Postavi
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={adminBtn.ghost} disabled={fuBusy} onClick={() => void saveFollowUp(atTen(1))}>
            Sutra 10:00
          </button>
          <button type="button" className={adminBtn.ghost} disabled={fuBusy} onClick={() => void saveFollowUp(atTen(3))}>
            Za 3 dana
          </button>
          <button type="button" className={adminBtn.ghost} disabled={fuBusy} onClick={() => void saveFollowUp(atTen(7))}>
            Za nedelju dana
          </button>
          {lead.nextFollowUpAt !== undefined ? (
            <button type="button" className={adminBtn.ghost} disabled={fuBusy} onClick={() => void saveFollowUp(null)}>
              Ukloni
            </button>
          ) : null}
        </div>
        {fuError ? (
          <p role="alert" aria-live="assertive" className="text-aura-xs text-aura-danger">
            {fuError}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}
