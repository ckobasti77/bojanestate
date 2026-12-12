/**
 * Admin CRM primitives (docs/design/DESIGN.md tokens, app scope): a calm, dense
 * work tool. Manrope everywhere, tabular figures, display serif only for the
 * page title. Controls 36–40px (44px hit area on touch), radius 10 / 16.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { checkboxClass } from "@/components/sites/auravozdovac/formStyles";
import {
  SOURCE_LABEL,
  STATUS_LABEL,
  TEMPERATURE_LABEL,
  type LeadSource,
  type LeadStatus,
  type Temperature,
} from "@/lib/admin/labels";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus";

/* ── Class recipes ───────────────────────────────────────────────────── */

export const adminBtn = {
  primary: `inline-flex h-10 items-center justify-center gap-2 rounded-aura-control bg-aura-accent px-4 text-aura-sm font-semibold text-aura-on-accent transition-[background-color,transform] duration-150 hover:bg-aura-accent-hi active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${focus}`,
  secondary: `inline-flex h-10 items-center justify-center gap-2 rounded-aura-control border border-aura-line-strong px-4 text-aura-sm font-semibold text-aura-ink transition-[background-color,border-color,transform] duration-150 hover:border-aura-ink-muted hover:bg-aura-surface-2 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${focus}`,
  ghost: `inline-flex h-9 items-center justify-center gap-2 rounded-aura-control px-3 text-aura-sm font-medium text-aura-ink-muted transition-[background-color,color] duration-150 hover:bg-aura-surface-2 hover:text-aura-ink disabled:pointer-events-none disabled:opacity-50 ${focus}`,
  danger: `inline-flex h-10 items-center justify-center gap-2 rounded-aura-control border border-aura-danger/60 px-4 text-aura-sm font-semibold text-aura-danger transition-[background-color] duration-150 hover:bg-aura-danger/10 disabled:pointer-events-none disabled:opacity-50 ${focus}`,
  icon: `inline-grid size-9 place-items-center rounded-aura-control text-aura-ink-muted transition-[background-color,color] duration-150 hover:bg-aura-surface-2 hover:text-aura-ink disabled:pointer-events-none disabled:opacity-40 ${focus}`,
} as const;

/** Text inputs, selects and textareas. */
export const adminInput = `w-full h-10 rounded-aura-control border border-aura-line-strong bg-aura-surface-2 px-3 text-aura-sm text-aura-ink placeholder:text-aura-ink-faint transition-[border-color] duration-150 hover:border-aura-ink-faint focus-visible:border-aura-accent ${focus} aria-invalid:border-aura-danger disabled:opacity-50`;
export const adminTextarea = `w-full min-h-24 rounded-aura-control border border-aura-line-strong bg-aura-surface-2 px-3 py-2 text-aura-sm leading-relaxed text-aura-ink placeholder:text-aura-ink-faint transition-[border-color] duration-150 hover:border-aura-ink-faint focus-visible:border-aura-accent ${focus} resize-y`;
export const adminSelect = `${adminInput} appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-8 [background-image:var(--admin-chevron)]`;
export const adminLabel = "text-aura-xs font-medium text-aura-ink-muted";
/** Token-drawn checkbox (same as the website forms). */
export const adminCheckbox = checkboxClass.replace("mt-0.5 ", "");
/** Panels / cards. */
export const adminCard = "rounded-aura-panel border border-aura-line bg-aura-surface";
/** Tabular figures. */
export const adminNum = "num tabular-nums";

/* ── Components ──────────────────────────────────────────────────────── */

export function PageHeader({
  title,
  description,
  actions,
  liveDescription = false,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** The description is built from live data (status chips, counters): it opts out of the word reveal. */
  liveDescription?: boolean;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-aura-display text-aura-3xl font-semibold leading-tight text-aura-ink">{title}</h1>
        {description ? (
          <p className="mt-1 text-aura-sm text-aura-ink-muted" data-reveal={liveDescription ? "off" : undefined}>
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className={adminLabel}>
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" aria-live="assertive" className="text-aura-xs text-aura-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-aura-xs text-aura-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

/** Pill with a label; status is always a word, colour is never the only cue. */
export function Chip({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-aura-line-strong bg-aura-raised px-2.5 text-aura-xs font-medium text-aura-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Funnel position as a filled-segments glyph (1–7 of 7) + the word. Lost = hollow, struck. */
export function StatusBadge({ status }: { status: LeadStatus }) {
  const lost = status === "izgubljen";
  const won = status === "prodato";
  return (
    <Chip
      className={cn(
        lost && "border-dashed text-aura-ink-muted",
        won && "border-aura-accent/70",
        status === "novo" && "border-aura-accent bg-aura-accent/15",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          status === "novo" && "bg-aura-accent",
          won && "bg-aura-accent",
          lost && "border border-aura-ink-faint",
          !lost && !won && status !== "novo" && "bg-aura-ink-muted",
        )}
      />
      {STATUS_LABEL[status]}
    </Chip>
  );
}

const TEMP_DOT: Record<Temperature, string> = {
  hladan: "bg-aura-room-1",
  mlak: "bg-aura-room-2",
  vruc: "bg-aura-room-3",
};

export function TemperatureBadge({ temperature }: { temperature?: Temperature | null }) {
  if (!temperature) return <span className="text-aura-xs text-aura-ink-faint">—</span>;
  return (
    <Chip>
      <span aria-hidden="true" className={cn("size-2 rounded-full", TEMP_DOT[temperature])} />
      {TEMPERATURE_LABEL[temperature]}
    </Chip>
  );
}

export function SourceBadge({ source }: { source: LeadSource }) {
  return <span className="text-aura-xs text-aura-ink-muted">{SOURCE_LABEL[source]}</span>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <p className="text-aura-md font-semibold text-aura-ink">{title}</p>
      {children ? <div className="max-w-md text-aura-sm text-aura-ink-muted">{children}</div> : null}
    </div>
  );
}

/** Loading placeholder rows. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-aura-control bg-aura-surface-2", className)} />;
}
