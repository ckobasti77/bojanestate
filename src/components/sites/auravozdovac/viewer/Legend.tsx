"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePhoneLandscape } from "./MobileSheet";
import { useReportInset } from "./useReportInset";
import { useViewer } from "./ViewerContext";
import { RoomSwatch, StatusSwatch } from "./swatches";
import { ROOM_COUNTS, unitsOnSide } from "@/lib/aura/units";
import { roomsText } from "@/lib/aura/viewer-dictionary";
import { cn } from "@/lib/utils";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { MOTION_OK, UI_MOTION } from "@/lib/aura/motion";
import { useWordReplay } from "@/hooks/useWordReplay";

/** Below xl the unit panel leaves too little room for the full legend card. */
const NARROW_MQ = "(max-width: 79.99rem)";
function useNarrow(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(NARROW_MQ);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(NARROW_MQ).matches,
    () => false,
  );
}

/** Mobile: a fixed, read-only key under the header. Never filters; that lives in the list. */
function MobileLegend() {
  const { t, activeFilterCount, resetFilters } = useViewer();
  const landscape = usePhoneLandscape();
  const ref = useRef<HTMLDivElement>(null);
  useReportInset(ref, "legend", "top");
  // Fades in once per appearance (the legend unmounts when the view or floor sheet leaves it).
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(el, { opacity: 0, ...UI_MOTION.short, clearProps: "opacity" });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  // Words replay once per appearance; filter changes only touch the pill, not the key.
  useWordReplay(ref, { preset: "chrome", selector: "[data-legend-words]" });
  const row = "flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5";
  const item = "flex items-center gap-1.5";
  return (
    <div ref={ref} className={cn("absolute inset-x-0 top-14 z-20 bg-aura-paper/90 px-3", landscape ? "py-1" : "pt-2 pb-2")}>
      <div
        role="group"
        aria-label={t.legend.title}
        className="flex flex-col items-center gap-y-1.5 text-aura-label text-aura-ink"
      >
        <div className={row}>
          {ROOM_COUNTS.map((n) => (
            <span key={n} className={item}>
              <RoomSwatch rooms={n} size={16} />
              <span data-legend-words>{roomsText(t, n)}</span>
            </span>
          ))}
        </div>
        <div className={row}>
          {(["available", "reserved", "sold"] as const).map((s) => (
            <span key={s} className={item}>
              <StatusSwatch status={s} size={16} />
              <span data-legend-words>{t.status[s]}</span>
            </span>
          ))}
        </div>
        {activeFilterCount > 0 && (
          <span className="flex items-center gap-2 rounded-full border border-aura-line-strong bg-aura-surface py-0.5 pr-0.5 pl-3">
            {t.mobile.legend.filtersOn.replace("{n}", String(activeFilterCount))}
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-12 rounded-full bg-aura-ink px-4 font-semibold text-aura-paper transition-transform duration-150 active:scale-[0.97]"
            >
              {t.mobile.legend.clear}
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

export function Legend() {
  const { t, filters, setFilters, hoverUnit, displayedSideId, isDesktop, view, filtersOpen, selectedId } = useViewer();
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);

  const counts = useMemo(() => {
    const side = unitsOnSide(displayedSideId);
    return ROOM_COUNTS.map((n) => side.filter((u) => u.rooms === n).length);
  }, [displayedSideId]);

  const toggle = (n: number) => {
    const next = filters.rooms.includes(n) ? filters.rooms.filter((r) => r !== n) : [...filters.rooms, n].sort();
    setFilters({ rooms: next });
  };

  if (!isDesktop) return view === "zgrada" ? <MobileLegend /> : null;

  const browseVisible = isDesktop && (view === "lista" || filtersOpen);
  const caption = "px-1 text-aura-xs text-aura-ink-muted";

  const card = (
    <div
      role="group"
      aria-label={t.legend.title}
      className="flex w-60 flex-col gap-1 rounded-aura-panel border border-aura-line bg-aura-glass p-3 backdrop-blur-[18px]"
    >
      <p className={caption}>{t.legend.rooms}</p>
      {ROOM_COUNTS.map((n, i) => {
        const on = filters.rooms.includes(n);
        return (
          <button
            key={n}
            type="button"
            title={t.legend.filterHint}
            aria-pressed={on}
            onClick={() => toggle(n)}
            onPointerEnter={() => hoverUnit(null)}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-aura-control px-2 text-aura-sm text-aura-ink transition-[opacity] active:bg-aura-raised lg:min-h-8",
              on ? "bg-aura-raised shadow-[inset_0_0_0_1px_var(--aura-accent)]" : "hover:bg-aura-surface-2",
            )}
          >
            <RoomSwatch rooms={n} />
            <span>{roomsText(t, n)}</span>
            <span className="ml-auto tabular-nums text-aura-ink-faint">{counts[i]}</span>
          </button>
        );
      })}
      <p className={cn(caption, "mt-2")}>{t.legend.status}</p>
      {(["available", "reserved", "sold"] as const).map((s) => (
        <div key={s} className="flex min-h-11 items-center gap-2 px-2 text-aura-sm text-aura-ink lg:min-h-8">
          <StatusSwatch status={s} />
          <span>{t.status[s]}</span>
        </div>
      ))}
    </div>
  );

  const compact = !isDesktop || (narrow && selectedId !== null);

  if (compact) {
    return (
      <div className={cn("absolute z-20 flex items-start gap-2", isDesktop ? "bottom-4 left-4 flex-col-reverse" : "left-3 top-[68px] flex-col")}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="min-h-11 rounded-aura-control border border-aura-line bg-aura-glass px-3 text-aura-sm text-aura-ink backdrop-blur-[18px] transition-[opacity] hover:bg-aura-surface-2 active:bg-aura-raised"
        >
          {open ? t.legend.hide : t.legend.show}
        </button>
        {open && card}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "absolute bottom-4 left-4 z-20 transition-transform duration-300 ease-out motion-reduce:transition-none",
        browseVisible ? "translate-x-[456px]" : "translate-x-0",
      )}
    >
      {card}
    </div>
  );
}
