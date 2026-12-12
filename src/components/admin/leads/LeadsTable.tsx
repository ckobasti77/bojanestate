"use client";

import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";
import { usePaginatedQuery, useQuery } from "convex/react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef } from "react";
import { adminBtn, adminCard, EmptyState, SourceBadge, Skeleton, StatusBadge, TemperatureBadge } from "@/components/admin/ui";
import { useLiveFade } from "@/components/admin/motion";
import { formatDate, formatRelative } from "@/lib/admin/labels";
import { cn } from "@/lib/utils";
import { FollowUp, unitList } from "./FollowUp";
import { toQueryArgs, type LeadFilters, type SortKey } from "./useLeadFilters";
import { useNow } from "./useNow";

type Lead = Doc<"leads">;

const DEFAULT_ORDER: Record<SortKey, "asc" | "desc"> = { updated: "desc", created: "desc", followUp: "asc" };

function Units({ ids }: { ids: string[] }) {
  if (ids.length === 0) return <span className="text-aura-ink-faint">—</span>;
  const { shown, more } = unitList(ids);
  return (
    <span className="num text-aura-sm text-aura-ink">
      {shown.join(", ")}
      {more > 0 ? <span className="text-aura-ink-muted"> +{more}</span> : null}
    </span>
  );
}

function Contact({ lead }: { lead: Lead }) {
  const line = [lead.email, lead.phone].filter(Boolean).join(" · ");
  return line ? <span className="block truncate text-aura-xs text-aura-ink-muted">{line}</span> : null;
}

function SortHeader({
  k,
  label,
  active,
  order,
  onSort,
}: {
  k: SortKey;
  label: string;
  active: SortKey;
  order: "asc" | "desc";
  onSort: (k: SortKey) => void;
}) {
  const on = active === k;
  const Icon = !on ? ChevronsUpDown : order === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={on ? (order === "asc" ? "ascending" : "descending") : "none"} className="px-3 py-2 text-left font-medium">
      <button
        type="button"
        onClick={() => onSort(k)}
        className={cn("inline-flex items-center gap-1 rounded-aura-control hover:text-aura-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus", on && "text-aura-ink")}
      >
        {label}
        <Icon aria-hidden="true" className="size-3.5" />
      </button>
    </th>
  );
}

export function LeadsTable({
  filters,
  update,
}: {
  filters: LeadFilters;
  update: (patch: Record<string, string | undefined>) => void;
}) {
  const args = toQueryArgs(filters);
  const { results, status, loadMore } = usePaginatedQuery(api.leads.list, args, { initialNumItems: 25 });
  const admins = useQuery(api.admins.listActive);
  const now = useNow();
  const names = useMemo(() => new Map((admins ?? []).map((a) => [a.userId as string, a.name])), [admins]);
  const searching = Boolean(args.search);
  // Live rows: one 150ms fade for rows that are new to the DOM, never a word replay.
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const rowIds = results.map((l) => l._id).join(",");
  useLiveFade(bodyRef, rowIds);
  useLiveFade(listRef, rowIds);

  const activeSort: SortKey = filters.sort ?? "updated";
  const activeOrder = filters.order ?? DEFAULT_ORDER[activeSort];

  function toggleSort(key: SortKey) {
    if (key === activeSort) update({ sort: key, order: activeOrder === "asc" ? "desc" : "asc" });
    else update({ sort: key, order: DEFAULT_ORDER[key] });
  }

  if (status === "LoadingFirstPage") {
    return (
      <div className={cn(adminCard, "flex flex-col gap-2 p-3")} aria-busy="true">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className={adminCard}>
        <EmptyState title="Nema lidova za ove filtere">Promenite ili poništite filtere da vidite više rezultata.</EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* md+: table */}
      <div className={cn(adminCard, "hidden overflow-x-auto md:block")}>
        <table className="w-full min-w-[60rem] border-collapse text-aura-sm">
          <caption className="sr-only">Lidovi</caption>
          <thead className="border-b border-aura-line text-aura-xs text-aura-ink-muted">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-medium">Ime</th>
              <th scope="col" className="px-3 py-2 text-left font-medium">Status</th>
              <th scope="col" className="px-3 py-2 text-left font-medium">Temperatura</th>
              <th scope="col" className="px-3 py-2 text-left font-medium">Izvor</th>
              <th scope="col" className="px-3 py-2 text-left font-medium">Stanovi</th>
              <th scope="col" className="px-3 py-2 text-left font-medium">Dodeljen</th>
              <SortHeader k="followUp" label="Follow-up" active={activeSort} order={activeOrder} onSort={toggleSort} />
              <SortHeader k="created" label="Kreiran" active={activeSort} order={activeOrder} onSort={toggleSort} />
              <SortHeader k="updated" label="Ažurirano" active={activeSort} order={activeOrder} onSort={toggleSort} />
            </tr>
          </thead>
          <tbody ref={bodyRef} data-reveal="off">
            {results.map((l) => (
              <tr key={l._id} data-live-row="" className="h-12 border-b border-aura-line last:border-b-0 hover:bg-aura-surface-2">
                <td className="max-w-64 px-3 py-1.5">
                  <Link
                    href={`/admin/lidovi/${l._id}`}
                    className="block rounded-aura-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus"
                  >
                    <span className="block truncate font-semibold text-aura-ink">{l.name}</span>
                    <Contact lead={l} />
                  </Link>
                </td>
                <td className="px-3 py-1.5"><StatusBadge status={l.status} /></td>
                <td className="px-3 py-1.5"><TemperatureBadge temperature={l.temperature} /></td>
                <td className="px-3 py-1.5"><SourceBadge source={l.source} /></td>
                <td className="px-3 py-1.5"><Units ids={l.unitIds} /></td>
                <td className="px-3 py-1.5 text-aura-ink-muted">
                  {l.assignedTo ? (names.get(l.assignedTo) ?? "—") : "—"}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5"><FollowUp lead={l} now={now} /></td>
                <td className="num whitespace-nowrap px-3 py-1.5 text-aura-ink-muted">{formatDate(l._creationTime)}</td>
                <td className="num whitespace-nowrap px-3 py-1.5 text-aura-ink-muted">{formatRelative(l.updatedAt, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* < md: stacked rows */}
      <ul ref={listRef} data-reveal="off" className="flex flex-col gap-2 md:hidden">
        {results.map((l) => (
          <li key={l._id} data-live-row="">
            <Link
              href={`/admin/lidovi/${l._id}`}
              className={cn(adminCard, "flex flex-col gap-2 p-3 hover:bg-aura-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus")}
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold text-aura-ink">{l.name}</span>
                <Contact lead={l} />
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge status={l.status} />
                <TemperatureBadge temperature={l.temperature} />
              </span>
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-aura-xs">
                <SourceBadge source={l.source} />
                <Units ids={l.unitIds} />
                <FollowUp lead={l} now={now} />
              </span>
              <span className="num text-aura-xs text-aura-ink-faint">
                {l.assignedTo ? `${names.get(l.assignedTo) ?? "—"} · ` : ""}
                kreiran {formatDate(l._creationTime)} · ažurirano {formatRelative(l.updatedAt, now)}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 text-aura-xs text-aura-ink-muted">
        <p className="num" aria-live="polite">
          Prikazano {results.length}
          {searching ? " · Rezultati pretrage (najviše 100)" : ""}
        </p>
        {status === "CanLoadMore" || status === "LoadingMore" ? (
          <button
            type="button"
            className={adminBtn.secondary}
            data-reveal="off"
            disabled={status === "LoadingMore"}
            onClick={() => loadMore(25)}
          >
            {status === "LoadingMore" ? "Učitavam…" : "Učitaj još"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
