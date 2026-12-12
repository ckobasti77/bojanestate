"use client";

import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { api } from "@convex/_generated/api";
import { errorMessage, LEAD_STATUSES, STATUS_LABEL, type Lead, type LeadStatus } from "@/lib/admin/labels";
import { Panel } from "../motion";
import { adminBtn, adminCard, adminSelect, adminTextarea, Field } from "../ui";

export function StatusControl({ lead }: { lead: Lead }) {
  const setStatus = useMutation(api.leads.setStatus);
  const uid = useId();
  const [pending, setPending] = useState<LeadStatus | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(status: LeadStatus, lostReason?: string) {
    setBusy(true);
    setError(null);
    try {
      await setStatus({ id: lead._id, status, lostReason });
      setPending(null);
      setReason("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function onChange(next: LeadStatus) {
    setError(null);
    if (next === lead.status) {
      setPending(null);
      return;
    }
    if (next === "izgubljen") {
      setPending(next);
      return;
    }
    setPending(null);
    void submit(next);
  }

  return (
    <Panel className={`${adminCard} p-4`} aria-labelledby={`${uid}-h`}>
      <h2 id={`${uid}-h`} className="mb-3 text-aura-md font-semibold text-aura-ink">
        Status
      </h2>
      <Field label="Faza u toku prodaje" htmlFor={`${uid}-s`} error={pending ? null : error} className="max-w-sm">
        <select
          id={`${uid}-s`}
          className={adminSelect}
          value={pending ?? lead.status}
          disabled={busy}
          onChange={(e) => onChange(e.target.value as LeadStatus)}
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </Field>
      {pending === "izgubljen" ? (
        <form
          className="mt-3 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (reason.trim()) void submit("izgubljen", reason.trim());
          }}
        >
          <Field label="Razlog gubitka" htmlFor={`${uid}-r`} error={error}>
            <textarea
              id={`${uid}-r`}
              className={adminTextarea}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              required
            />
          </Field>
          <div className="flex gap-2">
            <button type="submit" className={adminBtn.primary} disabled={busy || !reason.trim()}>
              Sačuvaj
            </button>
            <button
              type="button"
              className={adminBtn.secondary}
              disabled={busy}
              onClick={() => {
                setPending(null);
                setReason("");
                setError(null);
              }}
            >
              Otkaži
            </button>
          </div>
        </form>
      ) : null}
      {lead.status === "izgubljen" && lead.lostReason ? (
        <p className="mt-3 whitespace-pre-wrap text-aura-sm text-aura-ink-muted" data-reveal="off">
          <span className="font-medium text-aura-ink">Razlog gubitka:</span> {lead.lostReason}
        </p>
      ) : null}
    </Panel>
  );
}
