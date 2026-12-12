"use client";

import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { Panel } from "@/components/admin/motion";
import { UnitPicker } from "@/components/admin/UnitPicker";
import {
  adminCheckbox,
  adminBtn,
  adminCard,
  adminInput,
  adminSelect,
  adminTextarea,
  Chip,
  Field,
  PageHeader,
} from "@/components/admin/ui";
import {
  errorMessage,
  LEAD_STATUSES,
  LEAD_TEMPERATURES,
  LOCALE_LABEL,
  STATUS_LABEL,
  TEMPERATURE_LABEL,
  type LeadStatus,
  type Temperature,
} from "@/lib/admin/labels";

const SOURCE_QUICK_PICKS = ["Telefonski poziv", "Walk-in (prodajni objekat)", "Preporuka", "Sajam", "Drugo"] as const;
const STATUS_OPTIONS = LEAD_STATUSES.filter((s) => s !== "izgubljen");
const MAX_TAGS = 20;
const MAX_TAG_LEN = 40;

type FieldErrors = Partial<Record<string, string>>;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Panel as="fieldset" className={`${adminCard} min-w-0 p-5`}>
      <legend className="float-left mb-4 w-full text-aura-md font-semibold text-aura-ink">{title}</legend>
      <div className="clear-both grid gap-4 md:grid-cols-2">{children}</div>
    </Panel>
  );
}

function parseEur(raw: string): number | undefined {
  const t = raw.trim().replace(",", ".");
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

export function NewLeadForm() {
  const router = useRouter();
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const create = useMutation(api.leads.create);
  const admins = useQuery(api.admins.listActive);
  const me = useQuery(api.admins.me);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [locale, setLocale] = useState<"sr" | "en">("sr");
  const [sourceDetail, setSourceDetail] = useState("");
  const [unitIds, setUnitIds] = useState<string[]>([]);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [temperature, setTemperature] = useState<Temperature | "">("");
  const [message, setMessage] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [status, setStatus] = useState<LeadStatus>("novo");
  const [assigned, setAssigned] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState("");
  const [consent, setConsent] = useState(false);

  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [mergedId, setMergedId] = useState<string | null>(null);

  const assignedValue = assigned ?? me?.userId ?? "";

  function clearError(...keys: string[]) {
    setErrors((prev) => {
      if (!keys.some((k) => prev[k])) return prev;
      const next = { ...prev };
      for (const k of keys) delete next[k];
      return next;
    });
  }

  function addTags(raw: string) {
    const parts = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const next = [...tags];
    let tooLong = false;
    for (const p of parts) {
      if (p.length > MAX_TAG_LEN) {
        tooLong = true;
        continue;
      }
      if (next.length >= MAX_TAGS) break;
      if (!next.some((t) => t.toLowerCase() === p.toLowerCase())) next.push(p);
    }
    setTags(next);
    setTagDraft("");
    if (tooLong) setErrors((p) => ({ ...p, tags: `Tag može imati najviše ${MAX_TAG_LEN} znakova.` }));
    else clearError("tags");
  }

  function onTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTags(tagDraft);
    } else if (e.key === "Backspace" && tagDraft === "" && tags.length > 0) {
      setTags(tags.slice(0, -1));
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setFormError(null);
    setMergedId(null);

    const next: FieldErrors = {};
    if (!name.trim()) next.name = "Unesite ime i prezime.";
    if (!phone.trim() && !email.trim()) {
      next.phone = "Unesite telefon ili email (bar jedno).";
      next.email = "Unesite telefon ili email (bar jedno).";
    }
    const min = parseEur(budgetMin);
    const max = parseEur(budgetMax);
    if (budgetMin.trim() && min === undefined) next.budgetMinEur = "Unesite broj.";
    if (budgetMax.trim() && max === undefined) next.budgetMaxEur = "Unesite broj.";
    if (min !== undefined && max !== undefined && min > max) next.budgetMaxEur = "Budžet „do“ mora biti veći od „od“.";
    const followUpMs = followUp ? new Date(followUp).getTime() : undefined;
    if (followUp && Number.isNaN(followUpMs)) next.nextFollowUpAt = "Neispravan datum.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const pendingTag = tagDraft.trim();
    const finalTags = pendingTag && !tags.includes(pendingTag) && pendingTag.length <= MAX_TAG_LEN && tags.length < MAX_TAGS ? [...tags, pendingTag] : tags;

    setPending(true);
    try {
      const res = await create({
        name: name.trim(),
        locale,
        consentMarketing: consent,
        status,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(sourceDetail.trim() ? { sourceDetail: sourceDetail.trim() } : {}),
        ...(message.trim() ? { message: message.trim() } : {}),
        ...(unitIds.length ? { unitIds } : {}),
        ...(min !== undefined ? { budgetMinEur: min } : {}),
        ...(max !== undefined ? { budgetMaxEur: max } : {}),
        ...(temperature ? { temperature } : {}),
        ...(finalTags.length ? { tags: finalTags } : {}),
        ...(assignedValue ? { assignedTo: assignedValue as Id<"users"> } : {}),
        ...(followUpMs !== undefined ? { nextFollowUpAt: followUpMs } : {}),
      });
      if (res.merged) {
        setMergedId(res.leadId);
        setPending(false);
      } else {
        router.push(`/admin/lidovi/${res.leadId}`);
      }
    } catch (err) {
      setPending(false);
      const data = (err as { data?: unknown })?.data;
      const code = typeof data === "object" && data !== null ? (data as { code?: string }).code : undefined;
      const field = typeof data === "object" && data !== null ? (data as { field?: string }).field : undefined;
      const msg = errorMessage(err);
      if (code === "INVALID" && field) {
        const targets = field === "contact" ? ["phone", "email"] : field === "budget" ? ["budgetMaxEur"] : [field];
        setErrors(Object.fromEntries(targets.map((t) => [t, msg])));
      }
      setFormError(msg);
    }
  }

  const err = (k: string) => errors[k] ?? null;
  const inv = (k: string) => (errors[k] ? true : undefined);

  return (
    <>
      <PageHeader title="Novi lid" description="Ručni unos za telefonske pozive i posete u prodajnom objektu." />
      <form onSubmit={onSubmit} noValidate autoComplete="off" className="flex max-w-4xl flex-col gap-5">
        {mergedId ? (
          <div role="status" aria-live="polite" className={`${adminCard} border-aura-accent/60 p-4 text-aura-sm text-aura-ink`}>
            Lid sa ovim emailom/telefonom već postoji — unos je dodat u njegovu istoriju.{" "}
            <Link href={`/admin/lidovi/${mergedId}`} className="font-semibold text-aura-accent underline underline-offset-2">
              Otvori lid
            </Link>
          </div>
        ) : null}
        {formError ? (
          <div role="alert" aria-live="assertive" className={`${adminCard} border-aura-danger/60 p-4 text-aura-sm text-aura-danger`}>
            {formError}
          </div>
        ) : null}

        <Section title="Kontakt">
          <Field label="Ime i prezime *" htmlFor={id("name")} error={err("name")}>
            <input
              id={id("name")}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError("name");
              }}
              required
              maxLength={120}
              autoComplete="off"
              aria-invalid={inv("name")}
              className={adminInput}
            />
          </Field>
          <Field label="Jezik" htmlFor={id("locale")}>
            <select id={id("locale")} value={locale} onChange={(e) => setLocale(e.target.value as "sr" | "en")} className={adminSelect}>
              <option value="sr">{LOCALE_LABEL.sr}</option>
              <option value="en">{LOCALE_LABEL.en}</option>
            </select>
          </Field>
          <Field label="Telefon" htmlFor={id("phone")} error={err("phone")} hint="Telefon ili email je obavezan.">
            <input
              id={id("phone")}
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearError("phone", "email");
              }}
              autoComplete="off"
              aria-invalid={inv("phone")}
              className={`${adminInput} num`}
            />
          </Field>
          <Field label="Email" htmlFor={id("email")} error={err("email")}>
            <input
              id={id("email")}
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError("phone", "email");
              }}
              autoComplete="off"
              aria-invalid={inv("email")}
              className={adminInput}
            />
          </Field>
        </Section>

        <Section title="Kako je stigao">
          <Field label="Detalj izvora" htmlFor={id("source")} error={err("sourceDetail")} className="md:col-span-2">
            <input
              id={id("source")}
              value={sourceDetail}
              onChange={(e) => {
                setSourceDetail(e.target.value);
                clearError("sourceDetail");
              }}
              maxLength={200}
              autoComplete="off"
              aria-invalid={inv("sourceDetail")}
              className={adminInput}
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Brzi izbor izvora">
              {SOURCE_QUICK_PICKS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSourceDetail(p)}
                  aria-pressed={sourceDetail === p}
                  className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus"
                >
                  <Chip className={sourceDetail === p ? "border-aura-accent bg-aura-accent/15" : "hover:border-aura-ink-muted"}>{p}</Chip>
                </button>
              ))}
            </div>
          </Field>
        </Section>

        <Section title="Interesovanje">
          <Field label="Stanovi" htmlFor={id("units")} error={err("unitIds")} className="md:col-span-2">
            <UnitPicker id={id("units")} value={unitIds} onChange={setUnitIds} disabled={pending} />
          </Field>
          <Field label="Budžet od (EUR)" htmlFor={id("bmin")} error={err("budgetMinEur")}>
            <input
              id={id("bmin")}
              inputMode="decimal"
              value={budgetMin}
              onChange={(e) => {
                setBudgetMin(e.target.value);
                clearError("budgetMinEur", "budgetMaxEur");
              }}
              autoComplete="off"
              aria-invalid={inv("budgetMinEur")}
              className={`${adminInput} num`}
            />
          </Field>
          <Field label="Budžet do (EUR)" htmlFor={id("bmax")} error={err("budgetMaxEur")}>
            <input
              id={id("bmax")}
              inputMode="decimal"
              value={budgetMax}
              onChange={(e) => {
                setBudgetMax(e.target.value);
                clearError("budgetMinEur", "budgetMaxEur");
              }}
              autoComplete="off"
              aria-invalid={inv("budgetMaxEur")}
              className={`${adminInput} num`}
            />
          </Field>
          <Field label="Temperatura" htmlFor={id("temp")}>
            <select id={id("temp")} value={temperature} onChange={(e) => setTemperature(e.target.value as Temperature | "")} className={adminSelect}>
              <option value="">—</option>
              {LEAD_TEMPERATURES.map((t) => (
                <option key={t} value={t}>
                  {TEMPERATURE_LABEL[t]}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Tagovi"
            htmlFor={id("tags")}
            error={err("tags")}
            hint={`Zarez ili Enter dodaje tag (najviše ${MAX_TAGS}, do ${MAX_TAG_LEN} znakova).`}
          >
            <input
              id={id("tags")}
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={onTagKeyDown}
              onBlur={() => addTags(tagDraft)}
              disabled={tags.length >= MAX_TAGS}
              autoComplete="off"
              aria-invalid={inv("tags")}
              className={adminInput}
            />
            {tags.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5" aria-label="Dodati tagovi">
                {tags.map((t) => (
                  <li key={t}>
                    <Chip>
                      {t}
                      <button
                        type="button"
                        onClick={() => setTags(tags.filter((x) => x !== t))}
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
          </Field>
          <Field label="Poruka / napomena" htmlFor={id("msg")} error={err("message")} className="md:col-span-2">
            <textarea
              id={id("msg")}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                clearError("message");
              }}
              maxLength={4000}
              autoComplete="off"
              aria-invalid={inv("message")}
              className={adminTextarea}
            />
          </Field>
        </Section>

        <Section title="Prodaja">
          <Field label="Status" htmlFor={id("status")}>
            <select id={id("status")} value={status} onChange={(e) => setStatus(e.target.value as LeadStatus)} className={adminSelect}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Dodeljen" htmlFor={id("assigned")} error={err("assignedTo")}>
            <select
              id={id("assigned")}
              value={assignedValue}
              onChange={(e) => setAssigned(e.target.value)}
              aria-invalid={inv("assignedTo")}
              className={adminSelect}
            >
              <option value="">Nije dodeljen</option>
              {(admins ?? []).map((a) => (
                <option key={a.userId} value={a.userId}>
                  {a.name || a.email}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Follow-up" htmlFor={id("follow")} error={err("nextFollowUpAt")} hint="Opciono.">
            <input
              id={id("follow")}
              type="datetime-local"
              value={followUp}
              onChange={(e) => {
                setFollowUp(e.target.value);
                clearError("nextFollowUpAt");
              }}
              autoComplete="off"
              aria-invalid={inv("nextFollowUpAt")}
              className={`${adminInput} num`}
            />
          </Field>
          <div className="flex items-center gap-2.5 md:self-end md:pb-2.5">
            <input
              id={id("consent")}
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className={adminCheckbox}
            />
            <label htmlFor={id("consent")} className="text-aura-sm text-aura-ink">
              Marketing saglasnost
            </label>
          </div>
        </Section>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={adminBtn.primary}>
            {pending ? "Čuvanje…" : "Sačuvaj lid"}
          </button>
          <Link href="/admin/lidovi" className={adminBtn.secondary}>
            Otkaži
          </Link>
        </div>
      </form>
    </>
  );
}
