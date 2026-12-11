"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useViewer } from "./ViewerContext";
import { RoomSwatch, StatusSwatch } from "./swatches";
import { formatArea, formatPrice, isSoldLike, type Unit } from "@/lib/aura/units";
import { floorText, roomsText } from "@/lib/aura/viewer-dictionary";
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

const GRID = "grid grid-cols-[4.75rem_minmax(0,1fr)_4rem_4.5rem] gap-x-2";

export function UnitList() {
  const {
    t, locale, units, matches, matchCount, resetFilters, selectedId, selectUnit,
    hoveredId, hoverSource, hoverUnit, reducedMotion, isDesktop,
  } = useViewer();
  const [sort, setSort] = useState<SortKey>("floor");
  const rows = useRef(new Map<string, HTMLButtonElement>());

  const list = useMemo(() => units.filter(matches).sort(compare(sort)), [units, matches, sort]);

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
      <div className="flex flex-col gap-4 px-4 pb-6">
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
              const dim = isSoldLike(u.status);
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    aria-pressed={sel}
                    onClick={() => selectUnit(u.id)}
                    style={sel ? { boxShadow: "inset 0 0 0 2px var(--aura-accent)" } : undefined}
                    className={cn(
                      "flex min-h-[72px] w-full items-center gap-3 rounded-aura-control px-4 py-3 text-left active:scale-[0.97]",
                      sel ? "bg-aura-raised" : "bg-aura-surface",
                      dim ? "text-aura-ink-muted" : "text-aura-ink",
                    )}
                  >
                    <RoomSwatch rooms={u.rooms} size={16} />
                    <span className="min-w-0 flex-1">
                      <span className="num block text-aura-lead font-semibold">{u.id}</span>
                      <span className="block text-aura-md text-aura-ink-muted">
                        {floorText(t, u.floor)}, {roomsText(t, u.rooms)}, <span className="num">{formatArea(u.areaTotal, locale)}</span>
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                      <span className="flex items-center gap-2 text-aura-md">
                        <StatusSwatch status={u.status} size={16} />
                        {t.status[u.status]}
                      </span>
                      {!dim && (
                        <span className="num text-aura-body font-semibold">
                          {u.priceEur === null ? t.unit.priceOnRequest : formatPrice(u.priceEur, locale)}
                        </span>
                      )}
                    </span>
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
    <div className="flex min-h-0 flex-1 flex-col">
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

      {matchCount === 0 ? (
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
          {isDesktop && (
            <div className={cn(GRID, "sticky top-0 z-10 border-y border-aura-line bg-aura-surface px-4 py-1.5 text-aura-xs text-aura-ink-muted")}>
              <span>{t.list.colUnit}</span>
              <span>{t.list.colFloor}</span>
              <span>{t.list.colRooms}</span>
              <span className="text-right">{t.list.colArea}</span>
              <span className="sr-only">{t.list.colStatus}</span>
              <span className="sr-only">{t.list.colPrice}</span>
            </div>
          )}
          <ul role="list" className="m-0 list-none p-0">
            {list.map((u) => {
              const sel = selectedId === u.id;
              const hov = hoveredId === u.id;
              const dim = isSoldLike(u.status);
              return (
                <li key={u.id} className="border-b border-aura-line">
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) rows.current.set(u.id, el);
                      else rows.current.delete(u.id);
                    }}
                    aria-pressed={sel}
                    onClick={() => selectUnit(u.id)}
                    onPointerEnter={() => hoverUnit(u.id, "list")}
                    onPointerLeave={() => hoverUnit(null)}
                    onFocus={() => hoverUnit(u.id, "list")}
                    onBlur={() => hoverUnit(null)}
                    style={sel ? { boxShadow: "inset 0 0 0 2px var(--aura-accent)" } : undefined}
                    className={cn(
                      GRID,
                      "min-h-14 w-full items-center px-4 py-2.5 text-left text-aura-sm tabular-nums transition-[opacity] active:bg-aura-raised",
                      sel ? "bg-aura-raised" : hov ? "bg-aura-surface-2" : "hover:bg-aura-surface-2",
                      dim ? "text-aura-ink-faint" : "text-aura-ink",
                    )}
                  >
                    <span className="flex items-center gap-1.5 font-semibold">
                      <RoomSwatch rooms={u.rooms} size={12} />
                      {u.id}
                    </span>
                    <span>{floorText(t, u.floor)}</span>
                    <span>{roomsText(t, u.rooms)}</span>
                    <span className="text-right">{formatArea(u.areaTotal, locale)}</span>
                    <span className="col-start-2 mt-1 flex items-center gap-1.5">
                      <StatusSwatch status={u.status} size={12} />
                      {t.status[u.status]}
                    </span>
                    <span className="col-span-2 col-start-3 mt-1 text-right">
                      {dim ? "—" : u.priceEur === null ? t.unit.priceOnRequest : formatPrice(u.priceEur, locale)}
                    </span>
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
