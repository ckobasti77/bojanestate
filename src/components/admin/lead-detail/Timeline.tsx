"use client";

import {
  CalendarClock,
  CirclePlus,
  Copy,
  MessageSquareText,
  Pencil,
  PhoneCall,
  Repeat,
  type LucideIcon,
} from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import {
  FIELD_LABEL,
  formatDateTime,
  formatEur,
  TEMPERATURE_LABEL,
  type Temperature,
  INTERACTION_LABEL,
  SOURCE_LABEL,
  STATUS_LABEL,
} from "@/lib/admin/labels";
import { Panel, useLiveFade } from "../motion";
import { adminCard, Skeleton } from "../ui";
import { unitSummary } from "../UnitPicker";
import type { ActivityRow, AdminOption } from "./types";

type Entry = { icon: LucideIcon; title: ReactNode; detail?: string };

function fieldValue(field: string, v: unknown, admins: AdminOption[]): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Da" : "Ne";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "—";
  if (field === "assignedTo" && typeof v === "string") return admins.find((a) => a.userId === v)?.name ?? "Bivši admin";
  if (field === "temperature" && typeof v === "string" && v in TEMPERATURE_LABEL) {
    return TEMPERATURE_LABEL[v as Temperature];
  }
  if (field === "budget" && typeof v === "string") {
    // Stored as "150000–200000 EUR" ("…" = open end).
    const m = /^(\d+|…)–(\d+|…) EUR$/.exec(v);
    if (m) {
      const [min, max] = [m[1], m[2]].map((x) => (x === "…" ? "…" : formatEur(Number(x))));
      return `${min} – ${max}`;
    }
  }
  return String(v);
}

function describe(data: ActivityRow["data"], admins: AdminOption[]): Entry {
  switch (data.type) {
    case "created":
      return {
        icon: CirclePlus,
        title: `Lid kreiran — ${SOURCE_LABEL[data.source]}`,
        detail: [data.page, data.unitId ? unitSummary(data.unitId) : null].filter(Boolean).join(" · ") || undefined,
      };
    case "status_changed":
      return {
        icon: Repeat,
        title: `Status: ${STATUS_LABEL[data.from]} → ${STATUS_LABEL[data.to]}`,
        detail: data.lostReason ? `Razlog: ${data.lostReason}` : undefined,
      };
    case "field_changed":
      return {
        icon: Pencil,
        title: `${FIELD_LABEL[data.field]}: ${fieldValue(data.field, data.from, admins)} → ${fieldValue(data.field, data.to, admins)}`,
      };
    case "note_added":
      return { icon: MessageSquareText, title: `Beleška: ${data.excerpt}` };
    case "interaction_logged":
      return { icon: PhoneCall, title: `${INTERACTION_LABEL[data.kind]}: ${data.summary}` };
    case "follow_up_set":
      return {
        icon: CalendarClock,
        title: data.at === null ? "Follow-up uklonjen" : `Follow-up: ${formatDateTime(data.at)}`,
      };
    case "duplicate_merged":
      return {
        icon: Copy,
        title: `Ponovna prijava (${SOURCE_LABEL[data.source]}, poklapanje po ${data.matchedBy === "email" ? "emailu" : "telefonu"})`,
        detail:
          [data.message, data.unitId ? unitSummary(data.unitId) : null, data.page].filter(Boolean).join(" · ") ||
          undefined,
      };
    default: {
      data satisfies never;
      return { icon: Pencil, title: "Izmena" };
    }
  }
}

export function Timeline({ activities, admins }: { activities: ActivityRow[] | undefined; admins: AdminOption[] }) {
  const uid = useId();
  const listRef = useRef<HTMLOListElement>(null);
  useLiveFade(listRef, activities ? activities.map((a) => a._id).join(",") : "");
  return (
    <Panel className={`${adminCard} p-4`} aria-labelledby={`${uid}-h`}>
      <h2 id={`${uid}-h`} className="mb-3 text-aura-md font-semibold text-aura-ink">
        Istorija
      </h2>
      {activities === undefined ? (
        <Skeleton className="h-24 w-full" />
      ) : activities.length === 0 ? (
        <p className="text-aura-sm text-aura-ink-muted">Nema zabeleženih događaja.</p>
      ) : (
        <ol ref={listRef} data-reveal="off" className="flex flex-col">
          {activities.map((a, i) => {
            const { icon: Icon, title, detail } = describe(a.data, admins);
            return (
              <li key={a._id} className="relative flex gap-3 pb-4 last:pb-0" data-live-row="">
                {i < activities.length - 1 ? (
                  <span aria-hidden="true" className="absolute left-3 top-7 bottom-0 w-px bg-aura-line" />
                ) : null}
                <span className="relative grid size-6 shrink-0 place-items-center rounded-full border border-aura-line-strong bg-aura-raised text-aura-ink-muted">
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap break-words text-aura-sm text-aura-ink">{title}</p>
                  {detail ? <p className="whitespace-pre-wrap break-words text-aura-xs text-aura-ink-muted">{detail}</p> : null}
                  <p className="num text-aura-xs text-aura-ink-faint">
                    {a.actorName ?? "Sajt / sistem"} · {formatDateTime(a._creationTime)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
