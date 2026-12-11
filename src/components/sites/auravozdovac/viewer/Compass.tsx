"use client";

import { useEffect, useRef } from "react";
import { building } from "@/lib/aura/units";
import { cn } from "@/lib/utils";
import { useViewer } from "./ViewerContext";

/** Minimap: fixed north-up building footprint plus a view cone that follows the live camera bearing. */
export function Compass({ className }: { className?: string }) {
  const { t, locale, sideId, goToSide, subscribeBearing, getBearing, isDesktop } = useViewer();
  const coneRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const apply = (deg: number) => {
      coneRef.current?.setAttribute("transform", `rotate(${deg} 50 50)`);
    };
    apply(getBearing());
    return subscribeBearing(apply);
  }, [subscribeBearing, getBearing]);

  return (
    <nav
      aria-label={t.compass.label}
      className={cn(
        "relative shrink-0 rounded-full border border-aura-line bg-aura-glass font-aura-ui text-aura-ink backdrop-blur-[18px]",
        isDesktop ? "size-28" : "size-22",
        className,
      )}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full">
        <circle cx="50" cy="50" r="33" fill="none" stroke="var(--aura-line)" strokeWidth="0.75" />
        <line x1="50" y1="21" x2="50" y2="26" stroke="var(--aura-ink-muted)" strokeWidth="1.25" />
        <text
          x="50"
          y="17"
          textAnchor="middle"
          fontSize="9"
          fill="var(--aura-ink-muted)"
          style={{ fontFamily: "var(--font-aura-ui, inherit)" }}
        >
          {t.compass.north}
        </text>
        <rect
          x="28"
          y="40"
          width="44"
          height="20"
          rx="4"
          fill="var(--aura-surface-2)"
          stroke="var(--aura-line-strong)"
          strokeWidth="1"
        />
        <g ref={coneRef} transform="rotate(0 50 50)">
          <path d="M50 27 L42 38 L58 38 Z" fill="var(--aura-accent)" fillOpacity="0.85" />
        </g>
      </svg>

      {building.sides.map((side) => {
        const rad = (side.compassDeg * Math.PI) / 180;
        const left = 50 + 50 * Math.sin(rad);
        const top = 50 - 50 * Math.cos(rad);
        const current = side.id === sideId;
        const name = side.direction[locale];
        return (
          <button
            key={side.id}
            type="button"
            title={name}
            aria-label={t.sides.goTo.replace("{side}", side.label[locale])}
            aria-current={current ? "true" : undefined}
            onClick={() => goToSide(side.id)}
            style={{ left: `${left}%`, top: `${top}%` }}
            className="group absolute -mt-[22px] -ml-[22px] flex size-11 items-center justify-center rounded-full"
          >
            <span
              aria-hidden="true"
              className={cn(
                "block size-2.5 rounded-full border transition-transform duration-150 group-hover:scale-125 group-active:scale-90",
                current
                  ? "border-aura-accent bg-aura-accent"
                  : "border-aura-ink-muted bg-aura-surface group-hover:border-aura-ink group-hover:bg-aura-ink-muted",
              )}
            />
            <span className="sr-only">{name}</span>
          </button>
        );
      })}
    </nav>
  );
}
