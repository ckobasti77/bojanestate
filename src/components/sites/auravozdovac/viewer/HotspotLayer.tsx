"use client";

import { memo, useMemo, type KeyboardEvent, type PointerEvent } from "react";
import {
  formatArea,
  isSoldLike,
  roomColorVar,
  unitsOnSide,
  type Point,
  type SideId,
  type Unit,
} from "@/lib/aura/units";
import { floorText, roomsText } from "@/lib/aura/viewer-dictionary";
import { useViewer } from "./ViewerContext";

const pts = (poly: Point[], w: number, h: number) => poly.map(([x, y]) => `${x * w},${y * h}`).join(" ");

/**
 * Unit polygons for one side, drawn in the media's own pixel space (viewBox = w × h) inside
 * the stage frame, so they scale with the picture and can never drift.
 * Colour = room count; pattern = status; filtered-out units fade to 12%.
 */
export const HotspotLayer = memo(function HotspotLayer({
  side,
  width,
  height,
  hidden,
}: {
  side: SideId;
  width: number;
  height: number;
  hidden: boolean;
}) {
  const { t, locale, matches, hoveredId, hoverSource, selectedId, hoverUnit, selectUnit, floorSheet } = useViewer();
  // Phones: the floor chosen with the floor buttons is outlined, the other floors step back.
  // The open floor (floor sheet on phones, floor filter on desktop) is outlined, the rest dims.
  const floorFocus = floorSheet !== null ? floorSheet : null;

  // Keyboard order: top floor first, then left to right.
  const units = useMemo(() => {
    return unitsOnSide(side)
      .map((u) => ({ u, poly: u.hotspots[side]! }))
      .sort((a, b) => b.u.floor - a.u.floor || a.poly[0][0] - b.poly[0][0]);
  }, [side]);

  const label = (u: Unit) =>
    t.unit.hotspot
      .replace("{id}", u.id)
      .replace("{rooms}", roomsText(t, u.rooms))
      .replace("{area}", formatArea(u.areaTotal, locale))
      .replace("{floor}", floorText(t, u.floor))
      .replace("{status}", t.status[u.status]);

  const onEnter = (id: string) => (e: PointerEvent) => {
    if (e.pointerType !== "touch") hoverUnit(id, "stage");
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType !== "touch") hoverUnit(null);
  };
  const onKey = (id: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectUnit(id);
    }
  };

  return (
    <svg
      className="aura-hotspots absolute inset-0 h-full w-full"
      data-hidden={hidden}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="group"
      aria-label={t.hint.pointer}
    >
      <defs>
        {[1, 2, 3, 4].map((n) => (
          <pattern
            key={n}
            id={`aura-stripe-${n}`}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="16" style={{ fill: roomColorVar(n) }} fillOpacity="0.7" />
          </pattern>
        ))}
        <pattern id="aura-sold-hatch" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" style={{ fill: "var(--aura-paper)" }} fillOpacity="0.28" />
          <path d="M0 0L12 12M12 0L0 12" style={{ stroke: "var(--aura-ink)" }} strokeOpacity="0.45" strokeWidth="1.25" />
        </pattern>
      </defs>

      {units.map(({ u, poly }) => {
        const p = pts(poly, width, height);
        const match = matches(u);
        const soldLike = isSoldLike(u.status);
        const selected = selectedId === u.id;
        const active = selected || (hoveredId === u.id && hoverSource !== null);
        const color = roomColorVar(u.rooms);
        const fill = soldLike
          ? "url(#aura-sold-hatch)"
          : u.status === "reserved"
            ? `url(#aura-stripe-${Math.min(Math.max(u.rooms, 1), 4)})`
            : color;
        const fillOpacity = soldLike ? 0.9 : u.status === "reserved" ? (active ? 1 : 0.85) : active ? 0.62 : 0.4;
        const onFloor = floorFocus !== null && u.floor === floorFocus;
        const offFloor = floorFocus !== null && !onFloor && !selected;
        const groupOpacity = (!match ? 0.12 : soldLike ? (active ? 0.9 : 0.6) : 1) * (offFloor ? 0.35 : 1);

        return (
          <g
            key={u.id}
            className="aura-hotspot"
            data-unit={u.id}
            data-floor={u.floor}
            role="button"
            tabIndex={hidden ? -1 : 0}
            aria-label={label(u)}
            aria-pressed={selected}
            style={{ opacity: groupOpacity }}
            onPointerEnter={onEnter(u.id)}
            onPointerLeave={onLeave}
            onFocus={() => hoverUnit(u.id, "stage")}
            onBlur={() => hoverUnit(null)}
            onClick={() => selectUnit(u.id)}
            onKeyDown={onKey(u.id)}
          >
            <polygon
              className="aura-hotspot-shape"
              points={p}
              style={{
                fill,
                fillOpacity,
                stroke: soldLike ? "var(--aura-ink)" : color,
                strokeOpacity: soldLike ? 0.4 : 1,
                strokeWidth: soldLike ? 1 : 1.5,
                strokeDasharray: u.status === "reserved" ? "6 4" : undefined,
              }}
              vectorEffect="non-scaling-stroke"
            />
            {onFloor && !active && (
              <polygon
                points={p}
                style={{ fill: "none", stroke: "var(--aura-ink)", strokeOpacity: 0.85, strokeWidth: 1.75 }}
                vectorEffect="non-scaling-stroke"
              />
            )}
            {active && (
              <>
                <polygon
                  points={p}
                  style={{ fill: "none", stroke: "var(--aura-paper)", strokeOpacity: 0.7, strokeWidth: 6 }}
                  vectorEffect="non-scaling-stroke"
                />
                <polygon
                  points={p}
                  style={{ fill: "none", stroke: "var(--aura-ink)", strokeWidth: 2.5 }}
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
            <polygon
              className="aura-hotspot-focus"
              points={p}
              style={{ fill: "none", stroke: "var(--aura-focus)", strokeWidth: 3, strokeDasharray: "8 4" }}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>
  );
});
