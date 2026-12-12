"use client";

import { useRef, type ComponentProps } from "react";
import { useViewer } from "./ViewerContext";
import { RoomSwatch } from "./swatches";
import { AREA_RANGE, FLOOR_RANGE, FLOORS as BUILDING_FLOORS, ROOM_COUNTS, formatArea } from "@/lib/aura/units";
import { floorText, roomsText } from "@/lib/aura/viewer-dictionary";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { MOTION_OK, UI_MOTION } from "@/lib/aura/motion";
import { cn } from "@/lib/utils";

const FLOORS = Array.from(
  { length: FLOOR_RANGE.max - FLOOR_RANGE.min + 1 },
  (_, i) => FLOOR_RANGE.min + i,
);

const RANGE_CSS = `
.aura-range { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; background: transparent; appearance: none; -webkit-appearance: none; pointer-events: none; }
.aura-range::-webkit-slider-runnable-track { background: transparent; height: 100%; }
.aura-range::-moz-range-track { background: transparent; height: 100%; }
.aura-range::-webkit-slider-thumb { appearance: none; -webkit-appearance: none; pointer-events: auto; cursor: grab; width: 24px; height: 24px; margin-top: 10px; border-radius: 9999px; background: var(--aura-paper); border: 2px solid var(--aura-accent); transition: transform 120ms; }
.aura-range::-moz-range-thumb { pointer-events: auto; cursor: grab; width: 20px; height: 20px; border-radius: 9999px; background: var(--aura-paper); border: 2px solid var(--aura-accent); transition: transform 120ms; }
.aura-range:hover::-webkit-slider-thumb { transform: scale(1.1); }
.aura-range:active::-webkit-slider-thumb { transform: scale(0.95); cursor: grabbing; }
.aura-range:hover::-moz-range-thumb { transform: scale(1.1); }
.aura-range:active::-moz-range-thumb { transform: scale(0.95); cursor: grabbing; }
.aura-range:focus-visible { outline: none; }
.aura-range:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--aura-focus); outline-offset: 2px; }
.aura-range:focus-visible::-moz-range-thumb { outline: 2px solid var(--aura-focus); outline-offset: 2px; }
.aura-range:disabled { opacity: 0.4; }
@media (prefers-reduced-motion: reduce) { .aura-range::-webkit-slider-thumb, .aura-range::-moz-range-thumb { transition: none; } }
`;

const labelCls = "text-aura-sm font-medium text-aura-ink-muted";
const selectCls =
  "h-11 w-full rounded-aura-control border border-aura-line-strong bg-aura-surface px-3 text-aura-sm text-aura-ink transition-[opacity] hover:bg-aura-surface-2 active:bg-aura-raised disabled:opacity-40 disabled:pointer-events-none lg:h-10";

/**
 * Chip / switch toggle with 150ms micro feedback (scale + opacity only) when `on` flips.
 * Skips the first render and reduced motion; the tween is cleared so nothing lingers.
 */
function PulseButton({ on, ...props }: ComponentProps<"button"> & { on: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  const prev = useRef(on);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prev.current === on) return;
      prev.current = on;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          el,
          { scale: 0.95, opacity: 0.7 },
          { scale: 1, opacity: 1, ...UI_MOTION.micro, overwrite: "auto", clearProps: "transform,opacity" },
        );
      });
    },
    { dependencies: [on] },
  );
  return <button ref={ref} {...props} />;
}

/** Pill chip used by every mobile filter control (selected = ink fill). */
export function chipClass(on: boolean): string {
  return cn(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-4 py-2 text-aura-body transition-[background-color,border-color,color] duration-150 active:scale-[0.97]",
    on ? "border-aura-ink bg-aura-ink text-aura-paper" : "border-aura-line-strong bg-aura-surface text-aura-ink",
  );
}

/** Multi-select room-count chips (mobile). */
export function RoomChips() {
  const { t, filters, setFilters } = useViewer();
  const toggle = (n: number) =>
    setFilters({
      rooms: filters.rooms.includes(n) ? filters.rooms.filter((r) => r !== n) : [...filters.rooms, n].sort(),
    });
  return (
    <div className="grid grid-cols-2 gap-2 landscape:grid-cols-4">
      {ROOM_COUNTS.map((n) => {
        const on = filters.rooms.includes(n);
        return (
          <PulseButton key={n} on={on} type="button" aria-pressed={on} onClick={() => toggle(n)} className={chipClass(on)}>
            <RoomSwatch rooms={n} size={16} />
            <span>{roomsText(t, n)}</span>
          </PulseButton>
        );
      })}
    </div>
  );
}

/** "Samo slobodni" as a single toggle chip (mobile). */
export function AvailableChip() {
  const { t, filters, setFilters } = useViewer();
  return (
    <PulseButton
      on={filters.onlyAvailable}
      type="button"
      aria-pressed={filters.onlyAvailable}
      onClick={() => setFilters({ onlyAvailable: !filters.onlyAvailable })}
      className={chipClass(filters.onlyAvailable)}
    >
      {t.filters.onlyAvailable}
    </PulseButton>
  );
}

const mobileLabelCls = "mb-2 p-0 text-aura-label font-medium text-aura-ink-muted";
const mobileSelectCls =
  "min-h-12 w-full rounded-aura-control border border-aura-line-strong bg-aura-surface px-3 text-aura-body text-aura-ink";

/** Sheet body for phones: native floor selects, single-select area chips, room chips, availability chip. */
function MobileFilters() {
  const { t, filters, setFilters } = useViewer();
  const [fMin, fMax] = filters.floor;
  const [aMin, aMax] = filters.area;
  const { min, max } = AREA_RANGE;
  const clampA = (v: number) => Math.min(Math.max(v, min), max);

  const areaOptions: { label: string; range: [number, number] }[] = [
    { label: t.mobile.list.areaAny, range: [min, max] },
    { label: t.mobile.list.areaUpTo.replace("{max}", "50"), range: [min, clampA(50)] },
    { label: t.mobile.list.areaBetween.replace("{min}", "50").replace("{max}", "70"), range: [clampA(50), clampA(70)] },
    { label: t.mobile.list.areaBetween.replace("{min}", "70").replace("{max}", "90"), range: [clampA(70), clampA(90)] },
    { label: t.mobile.list.areaOver.replace("{min}", "90"), range: [clampA(90), max] },
  ];

  const floorSelect = (label: string, value: number, onChange: (v: number) => void) => (
    <label className="flex min-w-0 flex-col gap-1 text-aura-label text-aura-ink-muted">
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className={mobileSelectCls}>
        {BUILDING_FLOORS.map((n) => (
          <option key={n} value={n}>
            {floorText(t, n)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend data-panel-copy className={mobileLabelCls}>{t.filters.floor}</legend>
        <div className="grid grid-cols-2 gap-2">
          {floorSelect(t.filters.floorMin, fMin, (v) => setFilters({ floor: [v, Math.max(v, fMax)] }))}
          {floorSelect(t.filters.floorMax, fMax, (v) => setFilters({ floor: [Math.min(fMin, v), v] }))}
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend data-panel-copy className={mobileLabelCls}>{t.filters.area}</legend>
        <div className="flex flex-wrap gap-2">
          {areaOptions.map((o) => {
            const on = aMin === o.range[0] && aMax === o.range[1];
            return (
              <PulseButton
                key={o.label}
                on={on}
                type="button"
                aria-pressed={on}
                onClick={() => setFilters({ area: o.range })}
                className={chipClass(on)}
              >
                {o.label}
              </PulseButton>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend data-panel-copy className={mobileLabelCls}>{t.filters.rooms}</legend>
        <RoomChips />
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <AvailableChip />
      </div>
    </div>
  );
}

export function Filters({ compact, variant = "desktop" }: { compact?: boolean; variant?: "desktop" | "mobile" }) {
  if (variant === "mobile") return <MobileFilters />;
  return <DesktopFilters compact={compact} />;
}

function DesktopFilters({ compact }: { compact?: boolean }) {
  const { t, locale, units, filters, setFilters, resetFilters, matchCount, activeFilterCount } =
    useViewer();
  const [fMin, fMax] = filters.floor;
  const [aMin, aMax] = filters.area;

  const toggleRoom = (n: number) => {
    const next = filters.rooms.includes(n)
      ? filters.rooms.filter((r) => r !== n)
      : [...filters.rooms, n].sort();
    setFilters({ rooms: next });
  };

  const setFloor = (which: 0 | 1, v: number) => {
    setFilters({ floor: which === 0 ? [v, Math.max(v, fMax)] : [Math.min(fMin, v), v] });
  };
  const setArea = (which: 0 | 1, v: number) => {
    setFilters({ area: which === 0 ? [v, Math.max(v, aMax)] : [Math.min(aMin, v), v] });
  };

  const span = AREA_RANGE.max - AREA_RANGE.min || 1;
  const pct = (v: number) => ((v - AREA_RANGE.min) / span) * 100;
  const minOnTop = aMin > (AREA_RANGE.min + AREA_RANGE.max) / 2;

  return (
    <div className={cn("flex flex-col", compact ? "gap-4" : "gap-5")}>
      <style>{RANGE_CSS}</style>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend data-panel-copy className={cn(labelCls, "mb-2 p-0")}>{t.filters.rooms}</legend>
        <div className="grid grid-cols-2 gap-2">
          {ROOM_COUNTS.map((n) => {
            const on = filters.rooms.includes(n);
            return (
              <PulseButton
                key={n}
                on={on}
                type="button"
                aria-pressed={on}
                onClick={() => toggleRoom(n)}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-aura-control border px-3 text-aura-sm text-aura-ink transition-[background-color,border-color] duration-150 active:scale-[0.98] lg:h-10",
                  on
                    ? "border-aura-accent bg-aura-raised"
                    : "border-aura-line-strong bg-aura-surface hover:bg-aura-surface-2",
                )}
              >
                <RoomSwatch rooms={n} />
                <span>{roomsText(t, n)}</span>
              </PulseButton>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend data-panel-copy className={cn(labelCls, "mb-2 p-0")}>{t.filters.floor}</legend>
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label={t.filters.floorMin}
            value={fMin}
            onChange={(e) => setFloor(0, Number(e.target.value))}
            className={selectCls}
          >
            {FLOORS.map((n) => (
              <option key={n} value={n}>
                {floorText(t, n)}
              </option>
            ))}
          </select>
          <select
            aria-label={t.filters.floorMax}
            value={fMax}
            onChange={(e) => setFloor(1, Number(e.target.value))}
            className={selectCls}
          >
            {FLOORS.map((n) => (
              <option key={n} value={n}>
                {floorText(t, n)}
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend data-panel-copy className={cn(labelCls, "mb-1 p-0")}>{t.filters.area}</legend>
        <div className="relative h-11 px-3">
          <div className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded-full bg-aura-line-strong" />
          <div
            className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-aura-accent"
            style={{ left: `calc(12px + (100% - 24px) * ${pct(aMin) / 100})`, right: `calc(12px + (100% - 24px) * ${1 - pct(aMax) / 100})` }}
          />
          <input
            type="range"
            className="aura-range"
            aria-label={t.filters.areaMin}
            min={AREA_RANGE.min}
            max={AREA_RANGE.max}
            step={1}
            value={aMin}
            style={{ zIndex: minOnTop ? 2 : 1 }}
            onChange={(e) => setArea(0, Number(e.target.value))}
          />
          <input
            type="range"
            className="aura-range"
            aria-label={t.filters.areaMax}
            min={AREA_RANGE.min}
            max={AREA_RANGE.max}
            step={1}
            value={aMax}
            style={{ zIndex: minOnTop ? 1 : 2 }}
            onChange={(e) => setArea(1, Number(e.target.value))}
          />
        </div>
        <div className="flex justify-between text-aura-sm tabular-nums text-aura-ink">
          <span>{formatArea(aMin, locale)}</span>
          <span>{formatArea(aMax, locale)}</span>
        </div>
      </fieldset>

      <PulseButton
        on={filters.onlyAvailable}
        type="button"
        role="switch"
        aria-checked={filters.onlyAvailable}
        onClick={() => setFilters({ onlyAvailable: !filters.onlyAvailable })}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-aura-control px-1 text-left text-aura-sm text-aura-ink transition-[background-color] duration-150 hover:bg-aura-surface-2 active:bg-aura-raised lg:min-h-10"
      >
        <span>{t.filters.onlyAvailable}</span>
        <span
          aria-hidden="true"
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full border transition-[background-color,border-color] duration-150",
            filters.onlyAvailable ? "border-aura-accent bg-aura-accent" : "border-aura-line-strong bg-aura-surface-2",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 left-0.5 size-4.5 rounded-full bg-aura-paper transition-transform",
              filters.onlyAvailable && "translate-x-5",
            )}
          />
        </span>
      </PulseButton>

      <div className="flex items-center justify-between gap-3 border-t border-aura-line pt-3">
        <p aria-live="polite" className="text-aura-sm tabular-nums text-aura-ink-muted">
          {t.filters.shown.replace("{shown}", String(matchCount)).replace("{total}", String(units.length))}
        </p>
        <button
          type="button"
          onClick={resetFilters}
          disabled={activeFilterCount === 0}
          className="min-h-11 rounded-aura-control px-2 text-aura-sm font-medium text-aura-ink underline underline-offset-4 transition-[opacity] hover:bg-aura-surface-2 active:bg-aura-raised disabled:pointer-events-none disabled:no-underline disabled:opacity-40 lg:min-h-9"
        >
          {t.filters.reset}
        </button>
      </div>
    </div>
  );
}
