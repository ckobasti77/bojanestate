"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useViewer } from "./ViewerContext";
import { RoomSwatch, StatusSwatch } from "./swatches";
import { ROOM_COUNTS, unitsOnSide } from "@/lib/aura/units";
import { roomsText } from "@/lib/aura/viewer-dictionary";
import { cn } from "@/lib/utils";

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
