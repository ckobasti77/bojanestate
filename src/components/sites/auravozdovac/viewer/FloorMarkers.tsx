"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { UI_MOTION } from "@/lib/aura/motion";
import { gsap } from "@/lib/aura/gsap";
import { floorBands, unitsOnSideFloor, unitsRightEdge, type SideId } from "@/lib/aura/units";
import { floorText } from "@/lib/aura/viewer-dictionary";
import { cn } from "@/lib/utils";
import { useViewer } from "./ViewerContext";

/** Stage-space rectangle the markers may use (px, same origin as the stage). */
export type MarkerArea = { x1: number; y0: number; y1: number };

type FloorMarkersProps = {
  /** The transformed media box (stage-frame): markers follow its live x / y / scale. */
  frameRef: RefObject<HTMLDivElement | null>;
  side: SideId;
  mediaWidth: number;
  mediaHeight: number;
  area: MarkerArea | null;
  /** Shown at all (a main position with units, the building in view, no unit open). */
  visible: boolean;
  /** The building is turning (or a turn gesture is held): fade out, come back on arrival. */
  hidden: boolean;
};

/** Gap between the building's right edge and the markers. */
const GAP = 6;
/** Hit-area widths: phones ≥ 48 (touch target rule), desktop room for "6. sprat". */
const WIDTH_PHONE = 52;
const WIDTH_DESKTOP = 104;
/** Visual pill height cap; the hit area is the whole slot between the neighbouring floors. */
const PILL_MAX = 30;

/**
 * Floor markers on the building's right side, one per floor that has units on this side,
 * each centred on the real floor band of the current keyframe (from the units' hotspot
 * rectangles, `floorBands`). They live outside the transformed frame so labels never scale,
 * and a ticker keeps them on their floors through fits, panel shifts, pinch and pan.
 * Each button's hit area spans from the midpoint to the floor above to the midpoint to the
 * floor below: generous, no overlap, even where floors are closer than 48px on a phone.
 */
export function FloorMarkers({ frameRef, side, mediaWidth, mediaHeight, area, visible, hidden }: FloorMarkersProps) {
  const { t, isDesktop, floorSheet, openFloor, setView, reducedMotion } = useViewer();
  const layerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const areaRef = useRef(area);
  const last = useRef("");

  const bands = useMemo(() => floorBands(side), [side]);
  const right = useMemo(() => unitsRightEdge(side), [side]);
  const width = isDesktop ? WIDTH_DESKTOP : WIDTH_PHONE;

  useLayoutEffect(() => {
    areaRef.current = area;
  }, [area]);

  /** Read the frame's live transform and move the markers onto their floors (writes only on change). */
  const place = useCallback(
    (force = false) => {
      const frame = frameRef.current;
      const a = areaRef.current;
      if (!frame || !a) return;
      const x = Number(gsap.getProperty(frame, "x"));
      const y = Number(gsap.getProperty(frame, "y"));
      const s = Number(gsap.getProperty(frame, "scaleX"));
      const key = `${x.toFixed(1)}|${y.toFixed(1)}|${s.toFixed(4)}|${a.x1}|${a.y0}|${a.y1}|${bands.length}`;
      if (!force && key === last.current) return;
      last.current = key;

      const H = mediaHeight * s;
      const centers = bands.map((b) => y + b.center * H);
      const left = Math.min(x + right * mediaWidth * s + GAP, a.x1 - width);

      bands.forEach((_, i) => {
        const el = buttonRefs.current[i];
        if (!el) return;
        const c = centers[i];
        const above = i > 0 ? (centers[i - 1] + c) / 2 : c - (centers[1] !== undefined ? (centers[1] - c) / 2 : 16);
        const below = i < centers.length - 1 ? (c + centers[i + 1]) / 2 : c + (i > 0 ? (c - centers[i - 1]) / 2 : 16);
        const height = Math.max(below - above, 1);
        const inside = c >= a.y0 && c <= a.y1;
        el.style.transform = `translate3d(${left.toFixed(1)}px, ${above.toFixed(1)}px, 0)`;
        el.style.height = `${height.toFixed(1)}px`;
        // The slot is asymmetric where floors are unevenly spaced: the pill sits on the band centre.
        el.style.setProperty("--band-c", `${(c - above).toFixed(1)}px`);
        el.style.visibility = inside ? "" : "hidden";
      });
    },
    [frameRef, bands, right, mediaWidth, mediaHeight, width],
  );

  // Follow the frame every tick while shown (cheap: three cached reads and a string compare).
  useLayoutEffect(() => {
    if (!visible || hidden) return;
    place(true);
    const tick = () => place();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [visible, hidden, place]);

  // Out the moment the building starts to turn, back in (bottom floor first) once it settles.
  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const pills = layer.querySelectorAll<HTMLElement>("[data-marker-pill]");
    gsap.killTweensOf([layer, ...pills]);
    if (!visible || hidden) {
      gsap.to(layer, { autoAlpha: 0, duration: reducedMotion ? 0 : UI_MOTION.micro.duration, ease: "power2.in" });
      return;
    }
    gsap.set(layer, { autoAlpha: 1 });
    if (reducedMotion) {
      gsap.set(pills, { clearProps: "opacity,transform" });
      return;
    }
    gsap.fromTo(
      pills,
      { opacity: 0, x: -6 },
      {
        opacity: 1,
        x: 0,
        duration: UI_MOTION.short.duration,
        ease: UI_MOTION.short.ease,
        stagger: { each: 0.02, from: "end" },
        clearProps: "opacity,transform",
      },
    );
  }, [visible, hidden, side, reducedMotion]);

  const fill = (template: string, values: Record<string, string>) =>
    template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

  return (
    <div
      ref={layerRef}
      role="group"
      aria-label={t.floorMarkers.group}
      data-testid="floor-markers"
      data-side={side}
      className="pointer-events-none invisible absolute inset-0 z-20 overflow-hidden opacity-0"
    >
      {bands.map((band, i) => {
        const onSide = unitsOnSideFloor(side, band.floor);
        const free = onSide.filter((u) => u.status === "available").length;
        const selected = floorSheet === band.floor;
        const name = floorText(t, band.floor);
        const compact = band.floor === 0 ? t.floorMarkers.ground : String(band.floor);
        return (
          <button
            key={band.floor}
            ref={(el) => {
              buttonRefs.current[i] = el;
            }}
            type="button"
            data-floor-marker={band.floor}
            aria-pressed={selected}
            aria-label={fill(t.mobile.floors.button, { floor: name, free: String(free), total: String(onSide.length) })}
            onClick={() => {
              openFloor(selected ? null : band.floor);
              if (isDesktop && !selected) setView("lista");
            }}
            style={{ width }}
            className="group pointer-events-auto absolute left-0 top-0 outline-none"
          >
            <span
              data-marker-pill
              className={cn(
                "num absolute left-0 top-[var(--band-c,50%)] inline-flex h-[calc(100%-2px)] max-h-[30px] min-w-8 -translate-y-1/2 items-center justify-center rounded-full border px-2 text-aura-label leading-none font-semibold whitespace-nowrap shadow-[0_2px_10px_rgb(0_0_0/0.35)] transition-[background-color,color,transform] duration-150 group-active:scale-[0.96] group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-aura-focus",
                selected
                  ? "border-aura-ink bg-aura-ink text-aura-paper"
                  : "border-aura-line-strong bg-aura-surface/90 text-aura-ink group-hover:bg-aura-raised",
              )}
              style={{ maxHeight: PILL_MAX }}
            >
              {isDesktop ? name : compact}
            </span>
          </button>
        );
      })}
    </div>
  );
}
