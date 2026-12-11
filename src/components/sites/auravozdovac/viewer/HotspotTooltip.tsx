"use client";

import { formatArea, polygonBox, unitsById } from "@/lib/aura/units";
import { floorText, roomsText } from "@/lib/aura/viewer-dictionary";
import type { FrameLayout } from "./Stage";
import { RoomSwatch, StatusSwatch } from "./swatches";
import { useViewer } from "./ViewerContext";

/**
 * Hover / keyboard-focus card for a unit on the building. Positioned in stage coordinates
 * from the frame layout, above the unit (below it when there is no room above).
 */
export function HotspotTooltip({
  layout,
  hidden,
  containerWidth,
}: {
  layout: FrameLayout | null;
  hidden: boolean;
  containerWidth: number;
}) {
  const { t, locale, hoveredId, hoverSource, displayedSideId, selectedId, isDesktop } = useViewer();
  // Touch layouts select on tap and show the sheet; a hover card would only get in the way.
  if (!isDesktop || hidden || !layout || hoverSource !== "stage" || !hoveredId || hoveredId === selectedId) return null;
  const u = unitsById.get(hoveredId);
  const poly = u?.hotspots[displayedSideId];
  if (!u || !poly) return null;

  const b = polygonBox(poly);
  const W = layout.w * layout.s;
  const H = layout.h * layout.s;
  const cx = layout.x + ((b[0] + b[2]) / 2) * W;
  const top = layout.y + b[1] * H;
  const bottom = layout.y + b[3] * H;
  const below = top < 150;

  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-max max-w-[16rem] rounded-aura-control border border-aura-line bg-aura-glass px-3 py-2.5 text-aura-sm text-aura-ink backdrop-blur-[18px]"
      style={{
        left: Math.min(Math.max(cx, 130), containerWidth - 130),
        top: below ? bottom + 10 : top - 10,
        transform: below ? "translate(-50%, 0)" : "translate(-50%, -100%)",
      }}
    >
      <p className="flex items-baseline justify-between gap-4">
        <span className="font-aura-display text-aura-xl font-semibold leading-none">{u.id}</span>
        <span className="flex items-center gap-1.5 text-aura-xs text-aura-ink-muted">
          <StatusSwatch status={u.status} size={12} />
          {t.status[u.status]}
        </span>
      </p>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-aura-ink-muted">
        <span className="flex items-center gap-1.5 text-aura-ink">
          <RoomSwatch rooms={u.rooms} size={12} />
          {roomsText(t, u.rooms)}
        </span>
        <span className="num">{formatArea(u.areaTotal, locale)}</span>
        <span>{floorText(t, u.floor)}</span>
      </p>
    </div>
  );
}
