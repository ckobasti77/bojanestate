"use client";

import { useState } from "react";
import { Building2, ChevronLeft, ChevronRight, List, SlidersHorizontal } from "lucide-react";
import { sidesById } from "@/lib/aura/units";
import { BROWSE_W, EDGE, PANEL_W } from "./layout";
import { useViewer } from "./ViewerContext";

const iconBtn =
  "grid size-11 place-items-center rounded-full text-aura-ink transition-[background-color,transform] duration-150 hover:bg-aura-raised active:scale-95 disabled:opacity-40 disabled:hover:bg-transparent";

/** Previous / current side / next. */
function SideSwitcher({ compact }: { compact?: boolean }) {
  const { t, locale, sideId, stepSide } = useViewer();
  const side = sidesById[sideId];
  return (
    <div role="group" aria-label={t.sides.group} className="flex items-center gap-1">
      <button type="button" className={iconBtn} onClick={() => stepSide(-1)} aria-label={t.sides.prev}>
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <p
        className={`grid text-center leading-tight ${compact ? "w-28" : "w-36"}`}
        aria-live="polite"
        aria-atomic="true"
      >
        <span className={`font-aura-display font-semibold ${compact ? "text-aura-lg" : "text-aura-xl"}`}>
          {side.label[locale]}
        </span>
        <span className="text-aura-xs text-aura-ink-muted">{side.direction[locale]}</span>
      </p>
      <button type="button" className={iconBtn} onClick={() => stepSide(1)} aria-label={t.sides.next}>
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}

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

/** Floating chrome over the stage; centred in whatever the side panels leave free. */
export function StageControls() {
  const { isDesktop, view, filtersOpen, selectedId } = useViewer();
  const left = isDesktop && (view === "lista" || filtersOpen) ? BROWSE_W + EDGE : 0;
  const right = isDesktop && selectedId ? PANEL_W + EDGE : 0;
  const shift = (left - right) / 2;

  if (!isDesktop) {
    return (
      <>
        {view === "zgrada" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[76px] z-20 flex justify-center px-4">
            <Hint />
          </div>
        )}
        <nav className="absolute inset-x-0 bottom-0 z-[35] flex h-16 items-center justify-between gap-2 border-t border-aura-line bg-aura-glass px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-[18px]">
          {view === "zgrada" ? <SideSwitcher compact /> : <span />}
          <ViewTools compact />
        </nav>
      </>
    );
  }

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
        <div className="pointer-events-auto rounded-full border border-aura-line bg-aura-glass p-1 backdrop-blur-[18px]">
          <SideSwitcher />
        </div>
      </div>
    </>
  );
}
