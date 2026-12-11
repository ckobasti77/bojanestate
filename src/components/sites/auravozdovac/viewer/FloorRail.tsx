"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { FLOORS, unitsOnSideFloor } from "@/lib/aura/units";
import { floorText } from "@/lib/aura/viewer-dictionary";
import { cn } from "@/lib/utils";
import { useReportInset } from "./useReportInset";
import { useViewer } from "./ViewerContext";

/** Rail layouts, roomiest first; the first that fits the free height wins. */
type Fit = { columns: 1 | 2; gap: 8 | 4; caption: boolean };
const FITS: Fit[] = [
  { columns: 1, gap: 8, caption: true },
  { columns: 1, gap: 4, caption: true },
  { columns: 2, gap: 8, caption: true },
  { columns: 2, gap: 4, caption: false },
];

/** Floors top to bottom. In two columns each row is a pair, the higher floor on the right. */
function layoutFloors(columns: 1 | 2): number[] {
  const desc = [...FLOORS].sort((a, b) => b - a);
  if (columns === 1) return desc;
  const rows: number[][] = [];
  for (let i = 0; i < desc.length; i += 2) rows.push(desc.slice(i, i + 2).reverse());
  return rows.flat();
}

/**
 * Mobile "elevator panel": one button per floor on the right edge of the stage.
 * Falls back to two columns when a single column would not fit (phone landscape, big text).
 */
export function FloorRail() {
  const { t, isDesktop, view, displayedSideId, floorSheet, openFloor, selectedId } = useViewer();
  // Hidden while a sheet is open: the building gets the width back above the sheet, and the
  // floor sheet has its own "floor up / down" buttons.
  const visible = !isDesktop && view === "zgrada" && floorSheet === null && selectedId === null;

  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [fitIndex, setFitIndex] = useState(0);
  const { columns, gap, caption } = FITS[fitIndex];

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!visible || !wrap) return;
    const fit = () => {
      const capH = captionRef.current?.offsetHeight ?? 24;
      const btnH = buttonRef.current?.offsetHeight ?? 48;
      const needed = (f: Fit) => {
        const rows = Math.ceil(FLOORS.length / f.columns);
        return (f.caption ? capH + 8 : 0) + rows * btnH + (rows - 1) * f.gap;
      };
      const i = FITS.findIndex((f) => wrap.clientHeight >= needed(f));
      setFitIndex(i < 0 ? FITS.length - 1 : i);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [visible]);

  useReportInset(panelRef, "rail", "right", visible);

  if (!visible) return null;

  const fill = (template: string, values: Record<string, string>) =>
    template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

  return (
    <div
      ref={wrapRef}
      className="pointer-events-none absolute right-2 top-[calc(var(--aura-inset-top,120px)+8px)] bottom-[calc(var(--aura-inset-bottom,0px)+8px)] z-20 flex flex-col items-end justify-center pr-[env(safe-area-inset-right)]"
    >
      <div ref={panelRef} className="pointer-events-auto flex flex-col items-center gap-2">
        <p ref={captionRef} className={cn("text-center text-aura-label text-aura-ink-muted", !caption && "sr-only")}>
          {t.mobile.floors.label}
        </p>
        <div
          role="group"
          aria-label={t.mobile.floors.group}
          className={cn("grid", gap === 8 ? "gap-2" : "gap-1", columns === 2 ? "grid-cols-2" : "grid-cols-1")}
        >
          {layoutFloors(columns).map((floor, i) => {
            const onSide = unitsOnSideFloor(displayedSideId, floor);
            const free = onSide.filter((u) => u.status === "available").length;
            const empty = onSide.length === 0;
            const selected = floorSheet === floor;
            const name = floorText(t, floor);
            return (
              <button
                key={floor}
                ref={i === 0 ? buttonRef : undefined}
                type="button"
                aria-pressed={selected}
                aria-disabled={empty || undefined}
                aria-label={fill(empty ? t.mobile.floors.none : t.mobile.floors.button, {
                  floor: name,
                  free: String(free),
                  total: String(onSide.length),
                })}
                onClick={() => {
                  if (empty) return;
                  openFloor(selected ? null : floor);
                }}
                className={cn(
                  "num inline-flex size-[48px] items-center justify-center rounded-aura-control border text-aura-lead font-semibold transition-[transform,opacity] duration-150 active:scale-[0.97]",
                  selected
                    ? "border-aura-ink bg-aura-ink text-aura-paper"
                    : "border-aura-line-strong bg-aura-surface text-aura-ink",
                  empty && "opacity-40",
                )}
              >
                {floor === 0 ? t.mobile.floors.ground : floor}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
