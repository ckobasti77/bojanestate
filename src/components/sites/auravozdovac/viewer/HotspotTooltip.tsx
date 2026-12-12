"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { MOTION_OK } from "@/lib/aura/motion";
import { polygonBox, unitsById } from "@/lib/aura/units";
import type { FrameLayout } from "./Stage";
import { UnitSummary } from "./UnitSummary";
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
  const { locale, hoveredId, hoverSource, displayedSideId, selectedId, isDesktop } = useViewer();
  const cardRef = useRef<HTMLDivElement>(null);
  const shown = isDesktop && !hidden && !!layout && hoverSource === "stage" && !!hoveredId && hoveredId !== selectedId;

  // 150ms fade + 0.98 → 1 scale each time the card appears or changes unit (none under reduced motion).
  useGSAP(
    () => {
      const el = cardRef.current;
      if (!el || !shown) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          el,
          { opacity: 0, scale: 0.98 },
          { opacity: 1, scale: 1, duration: 0.15, ease: "power2.out", clearProps: "opacity,transform" },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [hoveredId, shown] },
  );

  // Touch layouts select on tap and show the sheet; a hover card would only get in the way.
  if (!shown || !layout || !hoveredId) return null;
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
      className="pointer-events-none absolute z-10 w-max max-w-[18rem]"
      style={{
        left: Math.min(Math.max(cx, 150), containerWidth - 150),
        top: below ? bottom + 10 : top - 10,
        transform: below ? "translate(-50%, 0)" : "translate(-50%, -100%)",
      }}
    >
      <div
        ref={cardRef}
        className="rounded-aura-control border border-aura-line bg-aura-glass px-3 py-2.5 text-aura-sm text-aura-ink backdrop-blur-[18px]"
      >
        <UnitSummary unit={u} locale={locale} variant="tooltip" />
      </div>
    </div>
  );
}
