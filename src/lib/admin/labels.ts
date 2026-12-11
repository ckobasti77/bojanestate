/**
 * Serbian (Latin) labels and formatters for the admin CRM. Convex stores ASCII
 * slugs (convex/lib/constants.ts); every label the UI shows comes from here.
 */
import type { Doc } from "@convex/_generated/dataModel";
import {
  INTERACTION_TYPES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_TEMPERATURES,
  type Interaction,
  type LeadSource,
  type LeadStatus,
  type Temperature,
  type TrackedField,
} from "@convex/lib/constants";

export { INTERACTION_TYPES, LEAD_SOURCES, LEAD_STATUSES, LEAD_TEMPERATURES };
export type { Interaction, LeadSource, LeadStatus, Temperature, TrackedField };
export type Lead = Doc<"leads">;

export const STATUS_LABEL: Record<LeadStatus, string> = {
  novo: "Novo",
  kontaktiran: "Kontaktiran",
  zainteresovan: "Zainteresovan",
  zakazan_obilazak: "Zakazan obilazak",
  ponuda: "Ponuda",
  rezervisano: "Rezervisano",
  prodato: "Prodato",
  izgubljen: "Izgubljen",
};

/** Statuses that end the pipeline (no follow-up expected). */
export const CLOSED_STATUSES: readonly LeadStatus[] = ["prodato", "izgubljen"];

export const SOURCE_LABEL: Record<LeadSource, string> = {
  website_contact: "Sajt: kontakt forma",
  website_enquiry: "Sajt: upit za stan",
  manual: "Ručni unos",
};

export const TEMPERATURE_LABEL: Record<Temperature, string> = {
  hladan: "Hladan",
  mlak: "Mlak",
  vruc: "Vruć",
};

export const INTERACTION_LABEL: Record<Interaction, string> = {
  call: "Poziv",
  email: "Email",
  meeting: "Sastanak",
};

export const FIELD_LABEL: Record<TrackedField, string> = {
  name: "Ime",
  email: "Email",
  phone: "Telefon",
  message: "Poruka",
  temperature: "Temperatura",
  assignedTo: "Dodeljen",
  budget: "Budžet",
  unitIds: "Stanovi",
  tags: "Tagovi",
  sourceDetail: "Detalj izvora",
  consentMarketing: "Marketing saglasnost",
};

export const LOCALE_LABEL = { sr: "Srpski", en: "Engleski" } as const;

/* ── Formatters (sr-Latn, Europe/Belgrade) ───────────────────────────── */

const TZ = "Europe/Belgrade";
const dateFmt = new Intl.DateTimeFormat("sr-Latn-RS", { day: "numeric", month: "numeric", year: "numeric", timeZone: TZ });
const dateTimeFmt = new Intl.DateTimeFormat("sr-Latn-RS", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});
const eurFmt = new Intl.NumberFormat("sr-Latn-RS", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const numFmt = new Intl.NumberFormat("sr-Latn-RS");

export const formatDate = (ms: number) => dateFmt.format(ms);
export const formatDateTime = (ms: number) => dateTimeFmt.format(ms);
export const formatEur = (n: number) => eurFmt.format(n);
export const formatNumber = (n: number) => numFmt.format(n);

export function formatBudget(min?: number, max?: number): string | null {
  if (min === undefined && max === undefined) return null;
  if (min !== undefined && max !== undefined) return `${formatEur(min)} – ${formatEur(max)}`;
  return min !== undefined ? `od ${formatEur(min)}` : `do ${formatEur(max!)}`;
}

/** "pre 5 min", "pre 3 h", "juče", else the date. */
export function formatRelative(ms: number, now = Date.now()): string {
  const diff = now - ms;
  const min = Math.round(diff / 60000);
  if (diff >= 0) {
    if (min < 1) return "upravo";
    if (min < 60) return `pre ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `pre ${h} h`;
    const d = Math.round(h / 24);
    if (d === 1) return "juče";
    if (d < 7) return `pre ${d} dana`;
  } else {
    const ahead = -min;
    if (ahead < 60) return `za ${ahead} min`;
    const h = Math.round(ahead / 60);
    if (h < 24) return `za ${h} h`;
    const d = Math.round(h / 24);
    if (d === 1) return "sutra";
    if (d < 7) return `za ${d} dana`;
  }
  return formatDate(ms);
}

/* ── Contact links ───────────────────────────────────────────────────── */

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
export const mailHref = (email: string) => `mailto:${email}`;

/** wa.me wants the international number without "+" or leading zeros. */
export function whatsAppHref(phone: string): string {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = `381${d.slice(1)}`;
  return `https://wa.me/${d}`;
}

/** Server error (ConvexError data) → a Serbian message. */
export function errorMessage(e: unknown): string {
  const data = (e as { data?: unknown })?.data;
  const code = typeof data === "object" && data !== null ? (data as { code?: string }).code : undefined;
  const field = typeof data === "object" && data !== null ? (data as { field?: string }).field : undefined;
  switch (code) {
    case "UNAUTHORIZED":
      return "Sesija je istekla ili nemate pristup. Prijavite se ponovo.";
    case "FORBIDDEN":
      return "Ovu belešku može da menja samo njen autor.";
    case "NOT_FOUND":
      return "Lid više ne postoji.";
    case "INVALID":
      return field ? `Proverite polje: ${INVALID_FIELD[field] ?? field}.` : "Proverite unete podatke.";
    default:
      return "Nešto nije u redu. Pokušajte ponovo.";
  }
}

const INVALID_FIELD: Record<string, string> = {
  name: "ime",
  email: "email",
  phone: "telefon",
  contact: "email ili telefon (bar jedno)",
  unitIds: "stanovi",
  tags: "tagovi",
  budget: "budžet (od ≤ do)",
  budgetMinEur: "budžet od",
  budgetMaxEur: "budžet do",
  assignedTo: "dodeljen",
  lostReason: "razlog gubitka",
  body: "tekst beleške",
  summary: "opis",
  message: "poruka",
  sourceDetail: "detalj izvora",
  at: "datum",
};
