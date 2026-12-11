"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { building } from "@/lib/aura/units";
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_TEMPERATURES,
  SOURCE_LABEL,
  STATUS_LABEL,
  TEMPERATURE_LABEL,
  type LeadSource,
  type LeadStatus,
  type Temperature,
} from "@/lib/admin/labels";
import { adminBtn, adminInput, adminSelect, Field } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { activeFilterCount, type LeadFilters } from "./useLeadFilters";

const UNIT_IDS = building.units.map((u) => u.id);

/** Text input that writes to the URL after a pause. */
function DebouncedInput({
  value,
  onCommit,
  transform,
  ...rest
}: {
  value: string;
  onCommit: (v: string) => void;
  transform?: (v: string) => string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Follow the URL when it changes from elsewhere (reset, dashboard link).
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setText(value);
  }
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <input
      {...rest}
      value={text}
      onChange={(e) => {
        const next = transform ? transform(e.target.value) : e.target.value;
        setText(next);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => onCommit(next.trim()), 300);
      }}
    />
  );
}

export function LeadFilterBar({
  filters,
  update,
  reset,
}: {
  filters: LeadFilters;
  update: (patch: Record<string, string | undefined>) => void;
  reset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const count = activeFilterCount(filters);
  const board = filters.view === "kanban";

  return (
    <section aria-label="Filteri" className="mb-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-aura-ink-faint" />
          <DebouncedInput
            type="search"
            aria-label="Pretraga lidova"
            placeholder="Pretraga: ime, email, telefon…"
            value={filters.q}
            onCommit={(v) => update({ q: v })}
            className={cn(adminInput, "pl-9")}
            autoComplete="off"
          />
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          className={cn(adminBtn.secondary, "md:hidden")}
        >
          Filteri ({count})
          <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>

      <div id={`${id}-panel`} className={cn("grid-cols-2 gap-3 md:grid md:grid-cols-3 lg:grid-cols-6", open ? "grid" : "hidden")}>
        <Field label="Status" htmlFor={`${id}-status`} hint={board ? "Kanban prikazuje sve statuse" : undefined}>
          <select
            id={`${id}-status`}
            className={adminSelect}
            value={filters.status ?? ""}
            disabled={board}
            onChange={(e) => update({ status: (e.target.value as LeadStatus) || undefined })}
          >
            <option value="">Svi statusi</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Izvor" htmlFor={`${id}-source`}>
          <select
            id={`${id}-source`}
            className={adminSelect}
            value={filters.source ?? ""}
            onChange={(e) => update({ source: (e.target.value as LeadSource) || undefined })}
          >
            <option value="">Svi izvori</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Temperatura" htmlFor={`${id}-temp`}>
          <select
            id={`${id}-temp`}
            className={adminSelect}
            value={filters.temperature ?? ""}
            onChange={(e) => update({ temperature: (e.target.value as Temperature) || undefined })}
          >
            <option value="">Sve temperature</option>
            {LEAD_TEMPERATURES.map((t) => (
              <option key={t} value={t}>
                {TEMPERATURE_LABEL[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Stan" htmlFor={`${id}-unit`}>
          <DebouncedInput
            id={`${id}-unit`}
            list={`${id}-units`}
            placeholder="npr. A1-500"
            autoComplete="off"
            value={filters.unitId ?? ""}
            transform={(v) => v.toUpperCase()}
            onCommit={(v) => update({ unitId: v })}
            className={cn(adminInput, "num")}
          />
          <datalist id={`${id}-units`}>
            {UNIT_IDS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </Field>
        <Field label="Kreiran od" htmlFor={`${id}-from`} hint={board ? "Ne važi za Kanban" : undefined}>
          <input
            id={`${id}-from`}
            type="date"
            className={cn(adminInput, "num")}
            value={filters.from ?? ""}
            max={filters.to}
            disabled={board}
            onChange={(e) => update({ from: e.target.value })}
          />
        </Field>
        <Field label="Kreiran do" htmlFor={`${id}-to`}>
          <input
            id={`${id}-to`}
            type="date"
            className={cn(adminInput, "num")}
            value={filters.to ?? ""}
            min={filters.from}
            disabled={board}
            onChange={(e) => update({ to: e.target.value })}
          />
        </Field>
      </div>

      {count > 0 ? (
        <div>
          <button type="button" onClick={reset} className={adminBtn.ghost}>
            <X aria-hidden="true" className="size-4" />
            Poništi filtere
          </button>
        </div>
      ) : null}
    </section>
  );
}
