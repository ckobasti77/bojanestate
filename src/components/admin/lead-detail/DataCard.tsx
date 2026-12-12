"use client";

import { useMutation } from "convex/react";
import { useId, useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
  errorMessage,
  formatBudget,
  LEAD_TEMPERATURES,
  LOCALE_LABEL,
  TEMPERATURE_LABEL,
  type Lead,
  type Temperature,
} from "@/lib/admin/labels";
import { adminBtn, adminCard, adminInput, adminSelect, adminTextarea, Chip, Field, adminCheckbox } from "../ui";
import { Panel } from "../motion";
import { UnitSummary } from "@/components/sites/auravozdovac/viewer/UnitSummary";
import { unitsById } from "@/lib/aura/units";
import { UnitPicker, unitSummary } from "../UnitPicker";
import type { AdminOption } from "./types";

const MAX_TAGS = 20;

/** A lead's apartment: rooms | area and price lead, code and status follow (unknown ids stay plain text). */
function AdminUnit({ id }: { id: string }) {
  const unit = unitsById.get(id);
  if (!unit) return <span className="num">{unitSummary(id)}</span>;
  return <UnitSummary unit={unit} locale="sr" variant="admin" className="max-w-md" />;
}

type Draft = {
  name: string;
  email: string;
  phone: string;
  message: string;
  temperature: Temperature | "";
  assignedTo: string;
  budgetMin: string;
  budgetMax: string;
  unitIds: string[];
  tags: string[];
  sourceDetail: string;
  consentMarketing: boolean;
};

function toDraft(l: Lead): Draft {
  return {
    name: l.name,
    email: l.email ?? "",
    phone: l.phone ?? "",
    message: l.message ?? "",
    temperature: l.temperature ?? "",
    assignedTo: l.assignedTo ?? "",
    budgetMin: l.budgetMinEur !== undefined ? String(l.budgetMinEur) : "",
    budgetMax: l.budgetMaxEur !== undefined ? String(l.budgetMaxEur) : "",
    unitIds: l.unitIds,
    tags: l.tags,
    sourceDetail: l.sourceDetail ?? "",
    consentMarketing: l.consentMarketing,
  };
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const textOrNull = (s: string) => (s.trim() === "" ? null : s.trim());
const numOrNull = (s: string) => (s.trim() === "" ? null : Number(s));

type Patch = {
  name?: string;
  email?: string | null;
  phone?: string | null;
  message?: string | null;
  sourceDetail?: string | null;
  temperature?: Temperature | null;
  assignedTo?: Id<"users"> | null;
  budgetMinEur?: number | null;
  budgetMaxEur?: number | null;
  unitIds?: string[];
  tags?: string[];
  consentMarketing?: boolean;
};

function buildPatch(l: Lead, d: Draft): Patch {
  const p: Patch = {};
  if (d.name.trim() !== l.name) p.name = d.name.trim();
  if (textOrNull(d.email) !== (l.email ?? null)) p.email = textOrNull(d.email);
  if (textOrNull(d.phone) !== (l.phone ?? null)) p.phone = textOrNull(d.phone);
  if (textOrNull(d.message) !== (l.message ?? null)) p.message = textOrNull(d.message);
  if (textOrNull(d.sourceDetail) !== (l.sourceDetail ?? null)) p.sourceDetail = textOrNull(d.sourceDetail);
  if ((d.temperature || null) !== (l.temperature ?? null)) p.temperature = d.temperature || null;
  if ((d.assignedTo || null) !== (l.assignedTo ?? null)) p.assignedTo = (d.assignedTo || null) as Id<"users"> | null;
  if (numOrNull(d.budgetMin) !== (l.budgetMinEur ?? null)) p.budgetMinEur = numOrNull(d.budgetMin);
  if (numOrNull(d.budgetMax) !== (l.budgetMaxEur ?? null)) p.budgetMaxEur = numOrNull(d.budgetMax);
  if (!sameList(d.unitIds, l.unitIds)) p.unitIds = d.unitIds;
  if (!sameList(d.tags, l.tags)) p.tags = d.tags;
  if (d.consentMarketing !== l.consentMarketing) p.consentMarketing = d.consentMarketing;
  return p;
}

function TagInput({ value, onChange, id }: { value: string[]; onChange: (v: string[]) => void; id: string }) {
  const [draft, setDraft] = useState("");

  function commit(raw: string) {
    const parts = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (parts.length) {
      const next = [...value];
      for (const t of parts) if (!next.includes(t) && next.length < MAX_TAGS) next.push(t.slice(0, 40));
      onChange(next);
    }
    setDraft("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commit(draft);
    } else if (e.key === "Backspace" && draft === "" && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tagovi">
          {value.map((t) => (
            <li key={t}>
              <Chip>
                {t}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x !== t))}
                  className={`${adminBtn.icon} -mr-1.5 size-5 rounded-full`}
                  aria-label={`Ukloni tag ${t}`}
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </Chip>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        id={id}
        className={adminInput}
        value={draft}
        onChange={(e) => (e.target.value.includes(",") ? commit(e.target.value) : setDraft(e.target.value))}
        onKeyDown={onKeyDown}
        onBlur={() => draft && commit(draft)}
        disabled={value.length >= MAX_TAGS}
        placeholder={value.length >= MAX_TAGS ? "Najviše 20 tagova" : "Unesi tag, zarez ili Enter"}
        autoComplete="off"
      />
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-aura-xs font-medium text-aura-ink-muted sm:pt-0.5">{label}</dt>
      <dd className="min-w-0 break-words text-aura-sm text-aura-ink">{children}</dd>
    </div>
  );
}

const dash = <span className="text-aura-ink-faint">—</span>;

export function DataCard({ lead, admins }: { lead: Lead; admins: AdminOption[] }) {
  const uid = useId();
  const update = useMutation(api.leads.update);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignedName = lead.assignedTo ? (admins.find((a) => a.userId === lead.assignedTo)?.name ?? "Bivši admin") : null;
  const budget = formatBudget(lead.budgetMinEur, lead.budgetMaxEur);

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const patch = buildPatch(lead, draft);
    if (Object.keys(patch).length === 0) {
      setDraft(null);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await update({ id: lead._id, ...patch });
      setDraft(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="text-aura-md font-semibold text-aura-ink">Podaci</h2>
      {!draft ? (
        <button
          type="button"
          className={adminBtn.secondary}
          onClick={() => {
            setError(null);
            setDraft(toDraft(lead));
          }}
        >
          Izmeni
        </button>
      ) : null}
    </div>
  );

  const readOnly = (
    <>
      <Row label="Jezik">{LOCALE_LABEL[lead.locale]}</Row>
      <Row label="Stranica">{lead.page ?? dash}</Row>
      <Row label="Saglasnost za kontakt">{lead.consentContact ? "Da" : "Ne"}</Row>
    </>
  );

  if (!draft) {
    return (
      <Panel className={`${adminCard} p-4`}>
        {header}
        <dl data-reveal="off" className="divide-y divide-aura-line">
          <Row label="Ime">{lead.name}</Row>
          <Row label="Email">{lead.email ?? dash}</Row>
          <Row label="Telefon">{lead.phone ?? dash}</Row>
          <Row label="Poruka">{lead.message ? <p className="whitespace-pre-wrap">{lead.message}</p> : dash}</Row>
          <Row label="Temperatura">{lead.temperature ? TEMPERATURE_LABEL[lead.temperature] : dash}</Row>
          <Row label="Dodeljen">{assignedName ?? "Niko"}</Row>
          <Row label="Budžet">{budget ? <span className="num">{budget}</span> : dash}</Row>
          <Row label="Stanovi">
            {lead.unitIds.length ? (
              <ul data-reveal="off" className="flex flex-col gap-2">
                {lead.unitIds.map((u) => (
                  <li key={u}>
                    <AdminUnit id={u} />
                  </li>
                ))}
              </ul>
            ) : (
              dash
            )}
          </Row>
          <Row label="Tagovi">
            {lead.tags.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {lead.tags.map((t) => (
                  <li key={t}>
                    <Chip>{t}</Chip>
                  </li>
                ))}
              </ul>
            ) : (
              dash
            )}
          </Row>
          <Row label="Detalj izvora">{lead.sourceDetail ?? dash}</Row>
          <Row label="Marketing saglasnost">{lead.consentMarketing ? "Da" : "Ne"}</Row>
          {readOnly}
        </dl>
      </Panel>
    );
  }

  return (
    <Panel className={`${adminCard} p-4`}>
      {header}
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ime" htmlFor={`${uid}-name`}>
            <input id={`${uid}-name`} className={adminInput} value={draft.name} maxLength={120} required onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Email" htmlFor={`${uid}-email`}>
            <input id={`${uid}-email`} type="email" className={adminInput} value={draft.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Telefon" htmlFor={`${uid}-phone`}>
            <input id={`${uid}-phone`} type="tel" className={adminInput} value={draft.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Detalj izvora" htmlFor={`${uid}-sd`}>
            <input id={`${uid}-sd`} className={adminInput} value={draft.sourceDetail} maxLength={200} onChange={(e) => set("sourceDetail", e.target.value)} />
          </Field>
          <Field label="Temperatura" htmlFor={`${uid}-temp`}>
            <select id={`${uid}-temp`} className={adminSelect} value={draft.temperature} onChange={(e) => set("temperature", e.target.value as Temperature | "")}>
              <option value="">—</option>
              {LEAD_TEMPERATURES.map((t) => (
                <option key={t} value={t}>
                  {TEMPERATURE_LABEL[t]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Dodeljen" htmlFor={`${uid}-as`}>
            <select id={`${uid}-as`} className={adminSelect} value={draft.assignedTo} onChange={(e) => set("assignedTo", e.target.value)}>
              <option value="">Niko</option>
              {admins.map((a) => (
                <option key={a.userId} value={a.userId}>
                  {a.name}
                </option>
              ))}
              {draft.assignedTo && !admins.some((a) => a.userId === draft.assignedTo) ? (
                <option value={draft.assignedTo}>Bivši admin</option>
              ) : null}
            </select>
          </Field>
          <Field label="Budžet od (EUR)" htmlFor={`${uid}-bmin`}>
            <input id={`${uid}-bmin`} type="number" inputMode="numeric" min={0} step={1000} className={`${adminInput} num`} value={draft.budgetMin} onChange={(e) => set("budgetMin", e.target.value)} />
          </Field>
          <Field label="Budžet do (EUR)" htmlFor={`${uid}-bmax`}>
            <input id={`${uid}-bmax`} type="number" inputMode="numeric" min={0} step={1000} className={`${adminInput} num`} value={draft.budgetMax} onChange={(e) => set("budgetMax", e.target.value)} />
          </Field>
        </div>
        <Field label="Poruka" htmlFor={`${uid}-msg`}>
          <textarea id={`${uid}-msg`} className={adminTextarea} value={draft.message} maxLength={4000} onChange={(e) => set("message", e.target.value)} />
        </Field>
        <Field label="Stanovi" htmlFor={`${uid}-units`}>
          <UnitPicker id={`${uid}-units`} value={draft.unitIds} onChange={(v) => set("unitIds", v)} />
          {draft.unitIds.length ? (
            <ul data-reveal="off" className="flex flex-col gap-1.5">
              {draft.unitIds.map((u) => (
                <li key={u}>
                  <AdminUnit id={u} />
                </li>
              ))}
            </ul>
          ) : null}
        </Field>
        <Field label="Tagovi" htmlFor={`${uid}-tags`} hint={`${draft.tags.length} / ${MAX_TAGS}`}>
          <TagInput id={`${uid}-tags`} value={draft.tags} onChange={(v) => set("tags", v)} />
        </Field>
        <label className="flex min-h-10 items-center gap-2.5 text-aura-sm text-aura-ink">
          <input type="checkbox" className={adminCheckbox} checked={draft.consentMarketing} onChange={(e) => set("consentMarketing", e.target.checked)} />
          Marketing saglasnost
        </label>
        <dl data-reveal="off" className="divide-y divide-aura-line border-t border-aura-line">{readOnly}</dl>
        {error ? (
          <p role="alert" aria-live="assertive" className="text-aura-sm text-aura-danger">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <button type="submit" className={adminBtn.primary} disabled={busy}>
            Sačuvaj
          </button>
          <button type="button" className={adminBtn.secondary} disabled={busy} onClick={() => setDraft(null)}>
            Otkaži
          </button>
        </div>
      </form>
    </Panel>
  );
}
