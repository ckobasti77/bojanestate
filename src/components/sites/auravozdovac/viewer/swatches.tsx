"use client";

import { useId } from "react";
import type { UnitStatus } from "@/lib/aura/units";
import { roomColorVar } from "@/lib/aura/units";

/**
 * Status is a pattern + a word, in neutral ink (DESIGN.md § Status):
 * available = solid, reserved = diagonal stripes, sold / unavailable = grey cross-hatch.
 * The same patterns are used by the hotspots, the legend, the list and the unit panel.
 */
export function StatusSwatch({ status, size = 14 }: { status: UnitStatus; size?: number }) {
  const id = useId().replace(/:/g, "");
  const soldLike = status === "sold" || status === "unavailable";
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <defs>
        <pattern id={`st-${id}`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2" height="4" fill="var(--aura-ink)" />
        </pattern>
        <pattern id={`sx-${id}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0L4 4M4 0L0 4" stroke="var(--aura-sold)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect
        x="0.5"
        y="0.5"
        width="13"
        height="13"
        rx="3"
        fill={status === "available" ? "var(--aura-ink)" : soldLike ? `url(#sx-${id})` : `url(#st-${id})`}
        stroke={soldLike ? "var(--aura-sold)" : "var(--aura-ink)"}
        strokeDasharray={status === "reserved" ? "2 1.5" : undefined}
      />
    </svg>
  );
}

/** Solid room-count colour chip (identity colour; always paired with a text label). */
export function RoomSwatch({ rooms, size = 14 }: { rooms: number; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <rect x="0.5" y="0.5" width="13" height="13" rx="3" fill={roomColorVar(rooms)} />
    </svg>
  );
}
