"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useViewer } from "./ViewerContext";
import { UnitSummary, unitSummaryLabel } from "./UnitSummary";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { UI_MOTION } from "@/lib/aura/motion";
import type { Unit } from "@/lib/aura/units";
import { floorText } from "@/lib/aura/viewer-dictionary";
import { cn } from "@/lib/utils";

type SortKey = "floor" | "area" | "price";

const byId = (a: Unit, b: Unit) => a.id.localeCompare(b.id, "en", { numeric: true });

function compare(key: SortKey): (a: Unit, b: Unit) => number {
  if (key === "floor") return (a, b) => a.floor - b.floor || byId(a, b);
  if (key === "area") return (a, b) => a.areaTotal - b.areaTotal || byId(a, b);
  // unknown prices last
  return (a, b) =>
    (a.priceEur ?? Number.POSITIVE_INFINITY) - (b.priceEur ?? Number.POSITIVE_INFINITY) || byId(a, b);
}

/** Desktop list rows are one two-line UnitSummary: facts + code on the left, price + status on the right. */
const HEAD = "flex items-baseline justify-between gap-3";

export function UnitList() {
  const {
    t, locale, units, matches, matchCount, resetFilters, selectedId, selectUnit,
    hoveredId, hoverSource, hoverUnit, reducedMotion, isDesktop, floorSheet, openFloor,
  } = useViewer();
  const [sort, setSort] = useState<SortKey>("floor");
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const scopeRef = useRef<HTMLDivElement>(null);
  const seenIds = useRef<Set<string> | null>(null);

  // Desktop only: a floor picked on the building narrows the list (the filters still apply).
  const floorFilter = isDesktop ? floorSheet : null;
  const list = useMemo(
    () => units.filter((u) => matches(u) && (floorFilter === null || u.floor === floorFilter)).sort(compare(sort)),
    [units, matches, sort, floorFilter],
  );
  const listKey = list.map((u) => u.id).join("|");

  // Rows that appear after a filter change fade in (150ms); rows that stay are never touched.
  useGSAP(
    () => {
      const root = scopeRef.current;
      const prev = seenIds.current;
      seenIds.current = new Set(list.map((u) => u.id));
      if (!root || !prev || reducedMotion) return;
      const fresh = Array.from(root.querySelectorAll<HTMLElement>("[data-row-id]")).filter(
        (el) => !prev.has(el.dataset.rowId ?? ""),
      );
      if (fresh.length === 0) return;
      gsap.fromTo(fresh, { opacity: 0 }, { opacity: 1, ...UI_MOTION.rowFade, clearProps: "opacity" });
    },
    { dependencies: [listKey, reducedMotion], scope: scopeRef },
  );

  useEffect(() => {
    if (hoverSource !== "stage" || !hoveredId) return;
    rows.current.get(hoveredId)?.scrollIntoView({
      block: "nearest",
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [hoveredId, hoverSource, reducedMotion]);

  const sorts: { key: SortKey; label: string }[] = [
    { key: "floor", label: t.list.sortFloor },
    { key: "area", label: t.list.sortArea },
    { key: "price", label: t.list.sortPrice },
  ];

  if (!isDesktop) {
    return (
      <div ref={scopeRef} className="flex flex-col gap-4 px-4 pb-6">
        <div>
          <span id="aura-sort-label" className="mb-2 block text-aura-label text-aura-ink-muted">
            {t.list.sort}
          </span>
          <div
            role="group"
            aria-labelledby="aura-sort-label"
            className="grid grid-cols-3 gap-1 rounded-aura-control border border-aura-line-strong p-1"
          >
            {sorts.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={sort === s.key}
                onClick={() => setSort(s.key)}
                className={cn(
                  "min-h-12 rounded-aura-control px-2 text-aura-md active:scale-[0.97]",
                  sort === s.key ? "bg-aura-ink font-medium text-aura-paper" : "text-aura-ink",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {matchCount === 0 ? (
          <div className="flex flex-col items-start gap-3 py-2">
            <p className="text-aura-body text-aura-ink">{t.filters.none}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-12 rounded-aura-control border border-aura-line-strong px-4 text-aura-body font-medium text-aura-ink active:scale-[0.97]"
            >
              {t.filters.reset}
            </button>
          </div>
        ) : (
          <ul role="list" className="m-0 flex list-none flex-col gap-2 p-0">
            {list.map((u) => {
              const sel = selectedId === u.id;
              return (
                <li key={u.id} data-row-id={u.id}>
                  <button
                    type="button"
                    aria-pressed={sel}
                    aria-label={unitSummaryLabel(u, locale)}
                    onClick={() => selectUnit(u.id)}
                    style={sel ? { boxShadow: "inset 0 0 0 2px var(--aura-accent)" } : undefined}
                    className={cn(
                      "flex min-h-[72px] w-full items-center rounded-aura-control px-3.5 py-3 text-left active:scale-[0.97]",
                      sel ? "bg-aura-raised" : "bg-aura-surface",
                    )}
                  >
                    <UnitSummary unit={u} locale={locale} variant="row" className="w-full" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div ref={scopeRef} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-3 py-2">
        <span id="aura-sort-label" className="text-aura-sm text-aura-ink-muted">
          {t.list.sort}
        </span>
        <div role="group" aria-labelledby="aura-sort-label" className="flex rounded-aura-control border border-aura-line-strong p-0.5">
          {sorts.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={sort === s.key}
              onClick={() => setSort(s.key)}
              className={cn(
                "min-h-10 rounded-aura-control px-3 text-aura-sm transition-[opacity] active:bg-aura-raised lg:min-h-8",
                sort === s.key ? "bg-aura-raised font-medium text-aura-ink" : "text-aura-ink-muted hover:bg-aura-surface-2",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {floorFilter !== null && (
        <div className="flex flex-wrap items-center gap-2 px-3 pb-2">
          <span className="inline-flex min-h-8 items-center rounded-aura-control border border-aura-line-strong bg-aura-surface-2 px-3 text-aura-sm text-aura-ink">
            {t.floorFilter.label.replace("{floor}", floorText(t, floorFilter))}
          </span>
          <button
            type="button"
            onClick={() => openFloor(null)}
            className="min-h-8 rounded-aura-control px-2 text-aura-sm text-aura-ink underline underline-offset-4 hover:bg-aura-surface-2"
          >
            {t.floorFilter.clear}
          </button>
        </div>
      )}

      {matchCount === 0 || list.length === 0 ? (
        <div className="flex flex-col items-start gap-3 px-4 py-6">
          <p className="text-aura-md text-aura-ink">{t.filters.none}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-11 rounded-aura-control border border-aura-line-strong px-4 text-aura-sm font-medium text-aura-ink transition-[opacity] hover:bg-aura-surface-2 active:bg-aura-raised"
          >
            {t.filters.reset}
          </button>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={cn(HEAD, "sticky top-0 z-10 border-y border-aura-line bg-aura-surface px-4 py-1.5 text-aura-xs text-aura-ink-muted")}>
            <span>
              {t.list.colRooms}, {t.list.colArea}
            </span>
            <span>
              {t.list.colPrice}
            </span>
          </div>
          <ul role="list" className="m-0 list-none p-0">
            {list.map((u) => {
              const sel = selectedId === u.id;
              const hov = hoveredId === u.id;
              return (
                <li key={u.id} data-row-id={u.id} className="border-b border-aura-line">
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) rows.current.set(u.id, el);
                      else rows.current.delete(u.id);
                    }}
                    aria-pressed={sel}
                    aria-label={unitSummaryLabel(u, locale)}
                    onClick={() => selectUnit(u.id)}
                    onPointerEnter={() => hoverUnit(u.id, "list")}
                    onPointerLeave={() => hoverUnit(null)}
                    onFocus={() => hoverUnit(u.id, "list")}
                    onBlur={() => hoverUnit(null)}
                    style={sel ? { boxShadow: "inset 0 0 0 2px var(--aura-accent)" } : undefined}
                    className={cn(
                      "flex min-h-14 w-full items-center px-4 py-2.5 text-left transition-[background-color] active:bg-aura-raised",
                      sel ? "bg-aura-raised" : hov ? "bg-aura-surface-2" : "hover:bg-aura-surface-2",
                    )}
                  >
                    <UnitSummary unit={u} locale={locale} variant="compact" className="w-full" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
