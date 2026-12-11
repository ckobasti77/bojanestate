"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  FLOORS,
  floorUnitsBySide,
  formatArea,
  formatPrice,
  isSoldLike,
  sidesById,
  unitsOnSideFloor,
  type Unit,
} from "@/lib/aura/units";
import { floorText, roomsText, unitsText } from "@/lib/aura/viewer-dictionary";
import { cn } from "@/lib/utils";
import { MobileSheet } from "./MobileSheet";
import { RoomSwatch, StatusSwatch } from "./swatches";
import { useViewer } from "./ViewerContext";

/** Bottom sheet (docked right in phone landscape) listing the apartments of one floor. */
export function FloorSheet() {
  const { t, locale, isDesktop, floorSheet, openFloor, selectedId, selectUnit, matches, displayedSideId } = useViewer();

  // Keep the last floor while the sheet animates out.
  const [latched, setLatched] = useState<number | null>(floorSheet);
  if (floorSheet !== null && floorSheet !== latched) setLatched(floorSheet);
  const floor = floorSheet ?? latched;

  if (isDesktop) return null;

  const open = floorSheet !== null && selectedId === null;
  const groups = floor === null ? [] : floorUnitsBySide(floor, displayedSideId);
  const title = floor === null ? "" : floorText(t, floor);
  const sideLabel = sidesById[displayedSideId].label[locale];
  const onThisSide = floor === null ? 0 : unitsOnSideFloor(displayedSideId, floor).length;
  const fill = (template: string, side: string) => template.replace("{side}", side);

  return (
    <MobileSheet
      open={open}
      onClose={() => openFloor(null)}
      label={title}
      insetKey="floor"
      peek={0.55}
      contentKey={floor}
      header={
        <>
          <h2 data-sheet-heading tabIndex={-1} className="font-aura-display text-aura-3xl font-semibold outline-none">
            {title}
          </h2>
          <p className="text-aura-md text-aura-ink-muted">{`${sideLabel}, ${unitsText(t, onThisSide)}`}</p>
        </>
      }
    >
      {floor !== null && <FloorStepper floor={floor} onGo={openFloor} />}
      {groups.length === 0 ? (
        <p className="py-2 text-aura-body text-aura-ink-muted">{t.mobile.floorSheet.empty}</p>
      ) : (
        groups.map((g, i) => (
          <section key={g.side} className={i > 0 ? "mt-5" : undefined}>
            <h3 className="mb-2 text-aura-label text-aura-ink-muted">
              {fill(i === 0 ? t.mobile.floorSheet.thisSide : t.mobile.floorSheet.otherSide, sidesById[g.side].label[locale])}
            </h3>
            <ul className="flex flex-col gap-2">
              {g.units.map((u) => (
                <li key={u.id}>
                  <UnitRow unit={u} dim={!matches(u)} onSelect={() => selectUnit(u.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </MobileSheet>
  );
}

/** Floor up / down without closing the sheet (the floor buttons hide while a sheet is open). */
function FloorStepper({ floor, onGo }: { floor: number; onGo: (floor: number) => void }) {
  const { t } = useViewer();
  const i = FLOORS.indexOf(floor);
  const below = i > 0 ? FLOORS[i - 1] : null;
  const above = i >= 0 && i < FLOORS.length - 1 ? FLOORS[i + 1] : null;
  const btn =
    "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-aura-control border border-aura-line-strong bg-aura-surface px-3 text-aura-body font-semibold text-aura-ink transition-[transform,opacity] duration-150 active:scale-[0.97] aria-disabled:opacity-40";
  return (
    <div className="mb-4 flex gap-2">
      <button
        type="button"
        className={btn}
        aria-disabled={below === null || undefined}
        onClick={() => below !== null && onGo(below)}
      >
        <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
        {t.mobile.floorSheet.down}
      </button>
      <button
        type="button"
        className={btn}
        aria-disabled={above === null || undefined}
        onClick={() => above !== null && onGo(above)}
      >
        <ChevronUp className="size-5 shrink-0" aria-hidden="true" />
        {t.mobile.floorSheet.up}
      </button>
    </div>
  );
}

function UnitRow({ unit: u, dim, onSelect }: { unit: Unit; dim: boolean; onSelect: () => void }) {
  const { t, locale } = useViewer();
  const sold = isSoldLike(u.status);
  const facts = [roomsText(t, u.rooms), formatArea(u.areaTotal, locale)].join(", ");
  const status = t.status[u.status];
  const price = sold ? null : u.priceEur === null ? t.unit.priceOnRequest : `${formatPrice(u.priceEur, locale)} ${t.unit.vat}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={[u.id, facts, status, price].filter(Boolean).join(", ")}
      className={cn(
        "flex min-h-16 w-full items-center gap-3 rounded-aura-control bg-aura-surface-2 px-4 py-3 text-left transition-[transform,opacity] duration-150 active:scale-[0.97]",
        dim && "opacity-60",
      )}
    >
      <RoomSwatch rooms={u.rooms} size={16} />
      <span className="min-w-0 flex-1">
        <span className="num block text-aura-lead font-semibold text-aura-ink">{u.id}</span>
        <span className="num block text-aura-md text-aura-ink-muted">{facts}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end text-right">
        <span className={cn("inline-flex items-center gap-2 text-aura-md", sold ? "text-aura-ink-muted" : "text-aura-ink")}>
          <StatusSwatch status={u.status} size={16} />
          {status}
        </span>
        {price && <span className="num text-aura-md text-aura-ink-muted">{price}</span>}
      </span>
    </button>
  );
}
