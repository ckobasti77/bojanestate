"use client";

import { useRef, useState } from "react";
import { Building2, List, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { BROWSE_W, EDGE, PANEL_W } from "./layout";
import { usePhoneLandscape } from "./MobileSheet";
import { useReportInset } from "./useReportInset";
import { SidePills } from "./SidePills";
import { useViewer } from "./ViewerContext";

/** Zgrada / Lista segmented control + Filteri. */
export function ViewTools({ compact }: { compact?: boolean }) {
  const { t, view, setView, filtersOpen, setFiltersOpen, activeFilterCount, isDesktop } = useViewer();
  const seg = (active: boolean) =>
    `flex h-9 items-center gap-1.5 rounded-full px-3 text-aura-sm font-medium transition-[background-color,color] duration-150 ${
      active ? "bg-aura-ink text-aura-paper" : "text-aura-ink hover:bg-aura-raised"
    }`;
  return (
    <div className="flex items-center gap-2">
      <div role="radiogroup" aria-label={t.view.group} className="flex rounded-full border border-aura-line bg-aura-surface p-0.5">
        <button
          type="button"
          role="radio"
          aria-checked={view === "zgrada"}
          className={seg(view === "zgrada")}
          onClick={() => setView("zgrada")}
        >
          <Building2 className="size-4" aria-hidden="true" />
          <span className={compact ? "sr-only" : undefined}>{t.view.building}</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={view === "lista"}
          className={seg(view === "lista")}
          onClick={() => {
            setView("lista");
            if (!isDesktop) setFiltersOpen(false);
          }}
        >
          <List className="size-4" aria-hidden="true" />
          <span className={compact ? "sr-only" : undefined}>{t.view.list}</span>
        </button>
      </div>
      <button
        type="button"
        aria-expanded={filtersOpen}
        onClick={() => setFiltersOpen(!filtersOpen)}
        className={`flex h-10 items-center gap-2 rounded-full border px-3.5 text-aura-sm font-medium transition-[background-color,border-color] duration-150 active:scale-95 ${
          filtersOpen
            ? "border-aura-ink bg-aura-ink text-aura-paper"
            : "border-aura-line bg-aura-surface text-aura-ink hover:bg-aura-raised"
        }`}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        <span className={compact ? "sr-only" : undefined}>{t.filters.open}</span>
        {activeFilterCount > 0 && (
          <span className="num grid size-5 place-items-center rounded-full bg-aura-accent text-aura-xs font-semibold text-aura-on-accent">
            {activeFilterCount}
          </span>
        )}
      </button>
    </div>
  );
}

/** One-time hint; fades once the visitor hovers, selects or turns the building. */
function Hint() {
  const { t, hoveredId, selectedId, sideId, isDesktop } = useViewer();
  const [initialSide] = useState(sideId);
  const [dismissed, setDismissed] = useState(false);
  const interacted = dismissed || !!hoveredId || !!selectedId || sideId !== initialSide;
  // Latch: once dismissed it stays hidden (state adjusted during render, React's documented pattern).
  if (interacted && !dismissed) setDismissed(true);
  return (
    <p
      aria-hidden={interacted}
      className={`pointer-events-none rounded-full border border-aura-line bg-aura-glass px-4 py-2 text-center text-aura-sm text-aura-ink backdrop-blur-[18px] transition-opacity duration-300 ${
        interacted ? "opacity-0" : "opacity-100"
      }`}
    >
      {isDesktop ? t.hint.pointer : t.hint.touch}
      <span className="text-aura-ink-muted">. {isDesktop ? t.hint.turn : t.hint.pan}.</span>
    </p>
  );
}

/** Mobile: Zgrada / Lista as a large two-segment switch. */
function ViewSwitch({ landscape }: { landscape: boolean }) {
  const { t, view, setView, openFloor, setFiltersOpen } = useViewer();
  const seg = (active: boolean) =>
    cn(
      "flex flex-1 items-center justify-center gap-2 rounded-full px-4 text-aura-lead font-semibold transition-[transform,background-color,color] duration-150 active:scale-[0.97]",
      "min-h-12",
      active ? "bg-aura-ink text-aura-paper" : "text-aura-ink",
    );
  return (
    <div
      role="radiogroup"
      aria-label={t.view.group}
      className={cn("flex rounded-full border border-aura-line bg-aura-surface p-1", landscape && "shrink-0")}
    >
      <button type="button" role="radio" aria-checked={view === "zgrada"} className={seg(view === "zgrada")} onClick={() => setView("zgrada")}>
        <Building2 className="size-5" aria-hidden="true" />
        {t.view.building}
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={view === "lista"}
        className={seg(view === "lista")}
        onClick={() => {
          setView("lista");
          openFloor(null);
          setFiltersOpen(false);
        }}
      >
        <List className="size-5" aria-hidden="true" />
        {t.view.list}
      </button>
    </div>
  );
}

/** Mobile bottom bar: sides (building view) + the Zgrada / Lista switch. */
function MobileControls() {
  const { view } = useViewer();
  const landscape = usePhoneLandscape();
  const ref = useRef<HTMLElement>(null);
  useReportInset(ref, "controls", "bottom");
  const sides = view === "zgrada";
  return (
    <nav
      ref={ref}
      className={cn(
        "absolute inset-x-0 bottom-0 z-[35] border-t border-aura-line bg-aura-paper px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]",
        landscape ? "flex items-center gap-2" : "flex flex-col gap-2",
      )}
    >
      {sides && <SidePills className={landscape ? "flex-1" : "w-full"} />}
      <ViewSwitch landscape={landscape} />
    </nav>
  );
}

/** Floating chrome over the stage; centred in whatever the side panels leave free. */
export function StageControls() {
  const { isDesktop, view, filtersOpen, selectedId } = useViewer();
  const left = isDesktop && (view === "lista" || filtersOpen) ? BROWSE_W + EDGE : 0;
  const right = isDesktop && selectedId ? PANEL_W + EDGE : 0;
  const shift = (left - right) / 2;

  if (!isDesktop) return <MobileControls />;

  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 top-[72px] z-20 flex justify-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translateX(${shift}px)` }}
      >
        {view === "zgrada" && <Hint />}
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translateX(${shift}px)` }}
      >
        <div className="pointer-events-auto flex max-w-[calc(100%-2rem)] rounded-full border border-aura-line bg-aura-glass p-1 backdrop-blur-[18px]">
          <SidePills />
        </div>
      </div>
    </>
  );
}
