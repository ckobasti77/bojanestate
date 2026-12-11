"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ChevronDown, X } from "lucide-react";
import { useViewer } from "./ViewerContext";
import { AvailableChip, Filters, RoomChips, chipClass } from "./Filters";
import { UnitList } from "./UnitList";
import { DEFAULT_FILTERS } from "@/lib/aura/viewer-state";
import { cn } from "@/lib/utils";

const closeBtn =
  "flex size-11 shrink-0 items-center justify-center rounded-aura-control text-aura-ink transition-[opacity] hover:bg-aura-surface-2 active:bg-aura-raised lg:size-10";

export function BrowsePanel() {
  const { isDesktop } = useViewer();
  return isDesktop ? <DesktopPanel /> : <MobileBrowse />;
}

function DesktopPanel() {
  const { t, view, setView, filtersOpen, setFiltersOpen, selectedId, reducedMotion, activeFilterCount } = useViewer();
  const visible = view === "lista" || filtersOpen;
  const showList = view === "lista";
  const ref = useRef<HTMLDivElement>(null);
  // In list mode the filters start folded (the list is the point); "Filteri" unfolds them.
  const [expanded, setExpanded] = useState(filtersOpen || activeFilterCount > 0);

  const [prevOpen, setPrevOpen] = useState(filtersOpen);
  if (prevOpen !== filtersOpen) {
    setPrevOpen(filtersOpen);
    setExpanded(filtersOpen);
  }

  useGSAP(
    () => {
      if (!visible || reducedMotion || !ref.current) return;
      gsap.fromTo(ref.current, { x: -16, opacity: 0 }, { x: 0, opacity: 1, duration: 0.24, ease: "power3.out" });
    },
    { dependencies: [visible, reducedMotion] },
  );

  const close = () => {
    if (showList) setView("zgrada");
    setFiltersOpen(false);
  };

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !selectedId) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, selectedId, showList]);

  if (!visible) return null;

  return (
    <div
      ref={ref}
      role="region"
      aria-label={showList ? t.list.title : t.filters.title}
      className={cn(
        "absolute left-4 top-[72px] z-30 flex w-[440px] flex-col overflow-hidden rounded-aura-panel border border-aura-line bg-aura-glass backdrop-blur-[18px]",
        showList ? "bottom-4" : "max-h-[calc(100%-88px)]",
      )}
    >
      <div className="flex items-center justify-between gap-2 py-2 pl-4 pr-2">
        <h2 className="font-aura-display text-aura-2xl text-aura-ink">
          {showList ? t.list.title : t.filters.title}
        </h2>
        <button type="button" onClick={close} aria-label={t.filters.close} className={closeBtn}>
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {showList ? (
        <>
          <div className="border-t border-aura-line">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              className="flex min-h-10 w-full items-center justify-between px-4 text-aura-sm font-medium text-aura-ink transition-[opacity] hover:bg-aura-surface-2 active:bg-aura-raised"
            >
              <span>
                {t.filters.title}
                {activeFilterCount > 0 && <span className="ml-2 tabular-nums text-aura-ink-muted">{activeFilterCount}</span>}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn("size-4 transition-transform motion-reduce:transition-none", expanded && "rotate-180")}
              />
            </button>
            {expanded && (
              <div className="max-h-[50%] px-4 pb-3 pt-1">
                <Filters compact />
              </div>
            )}
          </div>
          <div className="flex min-h-0 flex-1 flex-col border-t border-aura-line">
            <UnitList />
          </div>
        </>
      ) : (
        <div className="overflow-y-auto border-t border-aura-line px-4 pb-4 pt-3">
          <Filters />
        </div>
      )}
    </div>
  );
}

const textBtn =
  "inline-flex min-h-12 items-center rounded-aura-control px-3 text-aura-body font-medium text-aura-ink underline underline-offset-4 active:scale-[0.97]";

function MobileBrowse() {
  const { t, view, filters, filtersOpen, setFiltersOpen, resetFilters, units, matchCount, activeFilterCount } = useViewer();
  // Rooms and availability sit inline; only floor and area live behind "Više filtera".
  const hiddenCount =
    Number(filters.floor[0] !== DEFAULT_FILTERS.floor[0] || filters.floor[1] !== DEFAULT_FILTERS.floor[1]) +
    Number(filters.area[0] !== DEFAULT_FILTERS.area[0] || filters.area[1] !== DEFAULT_FILTERS.area[1]);
  return (
    <>
      {view === "lista" && (
        <div
          role="region"
          aria-label={t.list.title}
          className="absolute inset-x-0 top-14 bottom-[var(--aura-controls-h,140px)] z-30 overflow-y-auto overscroll-contain bg-aura-paper"
        >
          <div className="flex flex-col gap-4 px-4 pb-4 pt-4">
            <h2 className="font-aura-display text-aura-2xl text-aura-ink">
              {t.list.title} <span className="num text-aura-ink-muted">{matchCount}</span>
            </h2>
            <RoomChips />
            <div className="flex flex-wrap gap-2">
              <AvailableChip />
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                className={cn(chipClass(false), "font-medium")}
              >
                {t.mobile.list.moreFilters}
                {hiddenCount > 0 && (
                  <span className="num inline-flex min-w-7 items-center justify-center rounded-full bg-aura-ink px-2 text-aura-label text-aura-paper">
                    {hiddenCount}
                  </span>
                )}
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <p aria-live="polite" className="num text-aura-md text-aura-ink-muted">
                {t.filters.shown.replace("{shown}", String(matchCount)).replace("{total}", String(units.length))}
              </p>
              {activeFilterCount > 0 && (
                <button type="button" onClick={resetFilters} className={textBtn}>
                  {t.filters.reset}
                </button>
              )}
            </div>
          </div>
          <UnitList />
        </div>
      )}
      {filtersOpen && <FilterSheet />}
    </>
  );
}

function FilterSheet() {
  const { t, setFiltersOpen, resetFilters, matchCount, activeFilterCount, reducedMotion } = useViewer();
  const sheet = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    opener.current = document.activeElement;
    titleRef.current?.focus();
    return () => {
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);

  useGSAP(
    () => {
      if (reducedMotion || !sheet.current) return;
      gsap.fromTo(sheet.current, { yPercent: 8, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.24, ease: "power3.out" });
    },
    { dependencies: [reducedMotion] },
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      setFiltersOpen(false);
      return;
    }
    if (e.key !== "Tab" || !sheet.current) return;
    const items = Array.from(
      sheet.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), select, input, [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === titleRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <div className="absolute inset-0 z-[44] bg-aura-scrim" onClick={() => setFiltersOpen(false)} aria-hidden="true" />
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="aura-filter-sheet-title"
        onKeyDown={onKeyDown}
        className="absolute inset-x-0 bottom-0 z-[45] flex max-h-[90dvh] flex-col rounded-t-aura-panel bg-aura-surface"
      >
        <div className="flex items-center justify-between gap-2 py-2 pl-4 pr-2">
          <h2
            id="aura-filter-sheet-title"
            ref={titleRef}
            tabIndex={-1}
            className="font-aura-display text-aura-2xl text-aura-ink"
          >
            {t.filters.title}
          </h2>
          <button
            type="button"
            onClick={() => setFiltersOpen(false)}
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-aura-control px-3 text-aura-body font-medium text-aura-ink active:scale-[0.97]"
          >
            <X className="size-5" aria-hidden="true" />
            {t.mobile.sheet.close}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-2">
          <Filters variant="mobile" />
        </div>
        <div className="flex flex-col gap-1 border-t border-aura-line bg-aura-surface p-4">
          <button
            type="button"
            onClick={() => setFiltersOpen(false)}
            className="min-h-14 w-full rounded-aura-control bg-aura-accent px-4 py-2 text-aura-lead font-semibold text-aura-on-accent active:scale-[0.97]"
          >
            {t.filters.apply} <span className="num">({matchCount})</span>
          </button>
          <button
            type="button"
            onClick={resetFilters}
            disabled={activeFilterCount === 0}
            className={cn(textBtn, "self-center disabled:pointer-events-none disabled:opacity-40")}
          >
            {t.filters.reset}
          </button>
        </div>
      </div>
    </>
  );
}
