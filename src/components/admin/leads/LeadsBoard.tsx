"use client";

import { api } from "@convex/_generated/api";
import type { Doc, Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { X } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type DragEvent } from "react";
import { useLiveFade } from "@/components/admin/motion";
import { adminBtn, adminSelect, Skeleton, SourceBadge, TemperatureBadge } from "@/components/admin/ui";
import {
  errorMessage,
  LEAD_STATUSES,
  STATUS_LABEL,
  type LeadStatus,
} from "@/lib/admin/labels";
import { cn } from "@/lib/utils";
import { FollowUp, unitList } from "./FollowUp";
import { LostReasonDialog } from "./LostReasonDialog";
import { toBoardArgs, type LeadFilters } from "./useLeadFilters";
import { useNow } from "./useNow";

type Lead = Doc<"leads">;

const nowMs = () => Date.now();

export function LeadsBoard({ filters }: { filters: LeadFilters }) {
  const board = useQuery(api.leads.board, toBoardArgs(filters));
  const now = useNow();
  const [dragging, setDragging] = useState<{ id: Id<"leads">; from: LeadStatus } | null>(null);
  const [overStatus, setOverStatus] = useState<LeadStatus | null>(null);
  const [pendingLost, setPendingLost] = useState<{ id: Id<"leads">; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Cards are live data: a single 150ms fade for cards new to the DOM (first load, a card moved
  // into another column, a new lead), never a word replay.
  const boardRef = useRef<HTMLDivElement>(null);
  useLiveFade(boardRef, board ? LEAD_STATUSES.map((s) => board.columns[s].map((l) => l._id).join(",")).join("|") : "");

  const setStatus = useMutation(api.leads.setStatus).withOptimisticUpdate((store, args) => {
    for (const { args: queryArgs, value } of store.getAllQueries(api.leads.board)) {
      if (!value) continue;
      let moved: Lead | undefined;
      let from: LeadStatus | undefined;
      const columns = { ...value.columns };
      for (const s of LEAD_STATUSES) {
        const found = columns[s].find((l) => l._id === args.id);
        if (found) {
          moved = found;
          from = s;
          columns[s] = columns[s].filter((l) => l._id !== args.id);
        }
      }
      if (!moved || !from || from === args.status) continue;
      columns[args.status] = [
        {
          ...moved,
          status: args.status,
          lostReason: args.status === "izgubljen" ? args.lostReason : undefined,
          updatedAt: nowMs(),
        },
        ...columns[args.status],
      ];
      store.setQuery(api.leads.board, queryArgs, {
        columns,
        counts: { ...value.counts, [from]: value.counts[from] - 1, [args.status]: value.counts[args.status] + 1 },
      });
    }
  });

  function move(lead: Pick<Lead, "_id" | "name" | "status">, to: LeadStatus) {
    if (lead.status === to) return;
    if (to === "izgubljen") {
      setPendingLost({ id: lead._id, name: lead.name });
      return;
    }
    setError(null);
    setStatus({ id: lead._id, status: to }).catch((e: unknown) => setError(errorMessage(e)));
  }

  function confirmLost(reason: string) {
    if (!pendingLost) return;
    const { id } = pendingLost;
    setPendingLost(null);
    setError(null);
    setStatus({ id, status: "izgubljen", lostReason: reason }).catch((e: unknown) => setError(errorMessage(e)));
  }

  function findLead(id: Id<"leads">): Lead | undefined {
    if (!board) return undefined;
    for (const s of LEAD_STATUSES) {
      const l = board.columns[s].find((x) => x._id === id);
      if (l) return l;
    }
    return undefined;
  }

  function onDrop(e: DragEvent<HTMLElement>, to: LeadStatus) {
    e.preventDefault();
    setOverStatus(null);
    const id = (e.dataTransfer.getData("text/plain") || dragging?.id) as Id<"leads"> | undefined;
    setDragging(null);
    if (!id) return;
    const lead = findLead(id);
    if (lead) move(lead, to);
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <div role="alert" aria-live="assertive" className="flex items-start justify-between gap-3 rounded-aura-control border border-aura-danger/60 bg-aura-danger/10 px-3 py-2 text-aura-sm text-aura-ink">
          <p>{error}</p>
          <button type="button" className={cn(adminBtn.icon, "-my-1 size-7")} onClick={() => setError(null)} aria-label="Zatvori poruku">
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      <div
        ref={boardRef}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:snap-none md:px-0"
        aria-busy={board === undefined}
      >
        {LEAD_STATUSES.map((status) => {
          const cards = board?.columns[status] ?? [];
          const count = board?.counts[status];
          const over = overStatus === status && dragging !== null && dragging.from !== status;
          return (
            <section
              key={status}
              aria-label={STATUS_LABEL[status]}
              onDragOver={(e) => {
                if (!dragging) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (overStatus !== status) setOverStatus(status);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setOverStatus((s) => (s === status ? null : s));
                }
              }}
              onDrop={(e) => onDrop(e, status)}
              className={cn(
                "flex w-[17rem] shrink-0 snap-start flex-col rounded-aura-panel border bg-aura-surface transition-colors",
                over ? "border-aura-accent bg-aura-accent/10" : "border-aura-line",
              )}
            >
              <header className="flex items-center justify-between gap-2 border-b border-aura-line px-3 py-2.5">
                <h2 className="text-aura-sm font-semibold text-aura-ink">{STATUS_LABEL[status]}</h2>
                <span data-reveal="off" className="num text-aura-xs text-aura-ink-muted" title={count !== undefined && count > cards.length ? `Prikazano ${cards.length} od ${count}` : undefined}>
                  {count ?? "…"}
                </span>
              </header>
              <ul className="flex max-h-[calc(100dvh-22rem)] min-h-24 flex-col gap-2 overflow-y-auto p-2">
                {board === undefined ? (
                  <>
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                  </>
                ) : cards.length === 0 ? (
                  <li className="px-2 py-4 text-center text-aura-xs text-aura-ink-faint">Nema lidova</li>
                ) : (
                  cards.map((l) => {
                    const { shown, more } = unitList(l.unitIds, 3);
                    return (
                      <li
                        key={l._id}
                        data-reveal="off"
                        data-live-row=""
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", l._id);
                          e.dataTransfer.effectAllowed = "move";
                          setDragging({ id: l._id, from: l.status });
                        }}
                        onDragEnd={() => {
                          setDragging(null);
                          setOverStatus(null);
                        }}
                        className={cn(
                          "flex cursor-grab flex-col gap-2 rounded-aura-control border border-aura-line bg-aura-raised p-2.5 hover:border-aura-line-strong active:cursor-grabbing",
                          dragging?.id === l._id && "opacity-50",
                        )}
                      >
                        <Link
                          href={`/admin/lidovi/${l._id}`}
                          draggable={false}
                          className="truncate rounded-aura-control text-aura-sm font-semibold text-aura-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus"
                        >
                          {l.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <TemperatureBadge temperature={l.temperature} />
                          {shown.length > 0 ? (
                            <span className="num text-aura-xs text-aura-ink">
                              {shown.join(", ")}
                              {more > 0 ? <span className="text-aura-ink-muted"> +{more}</span> : null}
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-2 text-aura-xs">
                          <SourceBadge source={l.source} />
                          <FollowUp lead={l} now={now} />
                        </div>
                        <select
                          aria-label={`Premesti lid ${l.name} u…`}
                          value=""
                          onChange={(e) => {
                            const to = e.target.value as LeadStatus;
                            if (to) move(l, to);
                          }}
                          className={cn(adminSelect, "h-9 text-aura-xs")}
                        >
                          <option value="">Premesti u…</option>
                          {LEAD_STATUSES.filter((s) => s !== l.status).map((s) => (
                            <option key={s} value={s}>
                              {STATUS_LABEL[s]}
                            </option>
                          ))}
                        </select>
                      </li>
                    );
                  })
                )}
              </ul>
            </section>
          );
        })}
      </div>

      {pendingLost ? (
        <LostReasonDialog leadName={pendingLost.name} onConfirm={confirmLost} onCancel={() => setPendingLost(null)} />
      ) : null}
    </div>
  );
}
