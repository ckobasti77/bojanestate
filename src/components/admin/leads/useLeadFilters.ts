"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_TEMPERATURES,
  type LeadSource,
  type LeadStatus,
  type Temperature,
} from "@/lib/admin/labels";

export type View = "tabela" | "kanban";
export type SortKey = "updated" | "created" | "followUp";
export type SortOrder = "asc" | "desc";

export type LeadFilters = {
  view: View;
  status?: LeadStatus;
  source?: LeadSource;
  temperature?: Temperature;
  unitId?: string;
  /** YYYY-MM-DD (local) */
  from?: string;
  to?: string;
  q: string;
  sort?: SortKey;
  order?: SortOrder;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SORTS: readonly SortKey[] = ["updated", "created", "followUp"];
const ORDERS: readonly SortOrder[] = ["asc", "desc"];

function pick<T extends string>(value: string | null, list: readonly T[]): T | undefined {
  return list.find((x) => x === value);
}

function parseDate(s: string | null): string | undefined {
  return s && DATE_RE.test(s) ? s : undefined;
}

function dayMs(s: string, plusDays: number): number {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d + plusDays).getTime();
}

export function parseFilters(sp: URLSearchParams): LeadFilters {
  return {
    view: sp.get("view") === "kanban" ? "kanban" : "tabela",
    status: pick(sp.get("status"), LEAD_STATUSES),
    source: pick(sp.get("source"), LEAD_SOURCES),
    temperature: pick(sp.get("temperature"), LEAD_TEMPERATURES),
    unitId: sp.get("unitId")?.trim() || undefined,
    from: parseDate(sp.get("from")),
    to: parseDate(sp.get("to")),
    q: sp.get("q") ?? "",
    sort: pick(sp.get("sort"), SORTS),
    order: pick(sp.get("order"), ORDERS),
  };
}

/** Number of active filters (not counting view/sort). */
export function activeFilterCount(f: LeadFilters): number {
  return [f.status, f.source, f.temperature, f.unitId, f.from, f.to, f.q.trim()].filter(Boolean).length;
}

/** Args shared by api.leads.list and api.leads.exportRows. */
export function toQueryArgs(f: LeadFilters) {
  const search = f.q.trim();
  return {
    ...(f.status ? { status: f.status } : {}),
    ...(f.source ? { source: f.source } : {}),
    ...(f.temperature ? { temperature: f.temperature } : {}),
    ...(f.unitId ? { unitId: f.unitId } : {}),
    ...(f.from ? { from: dayMs(f.from, 0) } : {}),
    ...(f.to ? { to: dayMs(f.to, 1) } : {}),
    ...(search ? { search } : {}),
    ...(f.sort ? { sort: f.sort } : {}),
    ...(f.order ? { order: f.order } : {}),
  };
}

/** Args for api.leads.board. */
export function toBoardArgs(f: LeadFilters) {
  const search = f.q.trim();
  return {
    ...(f.source ? { source: f.source } : {}),
    ...(f.temperature ? { temperature: f.temperature } : {}),
    ...(f.unitId ? { unitId: f.unitId } : {}),
    ...(search ? { search } : {}),
  };
}

export function useLeadFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(new URLSearchParams(sp.toString())), [sp]);

  const spRef = useRef(sp);
  useEffect(() => {
    spRef.current = sp;
  }, [sp]);

  const update = useCallback(
    (patch: Record<string, string | undefined>) => {
      const p = new URLSearchParams(spRef.current.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === "") p.delete(k);
        else p.set(k, v);
      }
      const qs = p.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const reset = useCallback(
    () =>
      update({
        status: undefined,
        source: undefined,
        temperature: undefined,
        unitId: undefined,
        from: undefined,
        to: undefined,
        q: undefined,
      }),
    [update],
  );

  return { filters, update, reset };
}
