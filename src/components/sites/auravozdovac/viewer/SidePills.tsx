"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { MOTION_OK, UI_MOTION } from "@/lib/aura/motion";
import { SIDE_IDS, sidesById } from "@/lib/aura/units";
import { useWordReplay } from "@/hooks/useWordReplay";
import { cn } from "@/lib/utils";
import { useViewer } from "./ViewerContext";

/** The indicator is drawn at this width and scaled to the active pill (transform only). */
const BASE_W = 100;
/** Pills sit 2px inside their button, so neighbouring buttons touch and leave no dead zone. */
const INSET = 2;

const arrowBtn =
  "group grid size-12 shrink-0 place-items-center rounded-full text-aura-ink lg:size-11";
const arrowDisc =
  "grid size-10 place-items-center rounded-full transition-[background-color,transform] duration-150 group-hover:bg-aura-raised group-active:scale-95 lg:size-9";

/**
 * The building's sides as one compact bar: [prev] [scrolling pills] [next]. Used on desktop (in the
 * glass pill) and on mobile (in the bottom bar). The arrows are pinned outside the scroller; if the
 * pills do not fit, the row scrolls sideways and the active pill follows the current side.
 */
export function SidePills({ className }: { className?: string }) {
  const { t, locale, sideId, goToSide, stepSide, isDesktop, zoomed, resetZoom, reducedMotion } = useViewer();
  const barRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const sideRef = useRef(sideId);
  const placed = useRef(false);

  // The pill labels arrive word by word once, when the bar first mounts.
  useWordReplay(barRef, { active: true, preset: "chrome", selector: "button[role='radio']" });

  const place = (animate: boolean) => {
    const btn = pillRefs.current[sideRef.current];
    const indicator = indicatorRef.current;
    const scroller = scrollerRef.current;
    if (!btn || !indicator || !scroller || btn.offsetWidth === 0) return;
    const vars = { x: btn.offsetLeft + INSET, scaleX: (btn.offsetWidth - INSET * 2) / BASE_W };
    if (animate && placed.current) {
      gsap.to(indicator, { ...vars, ...UI_MOTION.short, overwrite: true });
    } else {
      gsap.set(indicator, vars);
    }
    placed.current = true;
    // Keep the active pill fully inside the scroller. Never scrollIntoView: it can move the page.
    const max = scroller.scrollWidth - scroller.clientWidth;
    const left = Math.min(Math.max(btn.offsetLeft + btn.offsetWidth / 2 - scroller.clientWidth / 2, 0), max);
    if (Math.abs(left - scroller.scrollLeft) > 1) {
      scroller.scrollTo({ left, behavior: animate && !reducedMotion ? "smooth" : "auto" });
    }
  };

  // Side changed (pill, arrow, keyboard, swipe on the building): slide the indicator, follow it.
  useGSAP(
    () => {
      sideRef.current = sideId;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => place(true));
      mm.add(`not ${MOTION_OK}`, () => {
        placed.current = false;
        place(false);
      });
      return () => mm.revert();
    },
    { dependencies: [sideId, locale, reducedMotion], scope: barRef },
  );

  // Resize or font changes move the pills: re-place the indicator without animating.
  useEffect(() => {
    const track = trackRef.current;
    const scroller = scrollerRef.current;
    if (!track || !scroller) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(track);
    ro.observe(scroller);
    return () => ro.disconnect();
    // `place` only reads refs and `reducedMotion`; the observer is rebuilt when that changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  const press = (event: PointerEvent<HTMLElement>, down: boolean) => {
    if (reducedMotion) return;
    const chip = event.currentTarget.querySelector("[data-chip]");
    if (chip) gsap.to(chip, { scale: down ? 0.97 : 1, ...UI_MOTION.micro, overwrite: "auto" });
  };

  return (
    <div ref={barRef} className={cn("flex min-w-0 items-center", className)}>
      <button type="button" className={arrowBtn} onClick={() => stepSide(-1)} aria-label={t.sides.prev}>
        <span className={arrowDisc}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </span>
      </button>
      <div
        ref={scrollerRef}
        className="min-w-0 grow snap-x snap-mandatory overflow-x-auto overscroll-x-contain touch-pan-x [scrollbar-width:none]! [&::-webkit-scrollbar]:hidden"
      >
        <div
          ref={trackRef}
          role="radiogroup"
          aria-label={t.sides.group}
          className="relative mx-auto flex w-max items-center rounded-full bg-aura-raised"
        >
          <span
            ref={indicatorRef}
            aria-hidden="true"
            style={{ width: BASE_W }}
            className="pointer-events-none absolute top-1/2 left-0 z-0 h-10 origin-left -translate-y-1/2 rounded-full bg-aura-ink will-change-transform lg:h-9"
          />
          {SIDE_IDS.map((id) => {
            const side = sidesById[id];
            const selected = id === sideId;
            return (
              <button
                key={id}
                ref={(el) => {
                  pillRefs.current[id] = el;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${side.label[locale]}, ${side.direction[locale]}`}
                onClick={() => {
                  if (!isDesktop && zoomed) resetZoom();
                  goToSide(id);
                }}
                onPointerDown={(e) => press(e, true)}
                onPointerUp={(e) => press(e, false)}
                onPointerLeave={(e) => press(e, false)}
                onPointerCancel={(e) => press(e, false)}
                className="relative z-10 grid min-h-12 snap-center place-items-center rounded-full px-0.5 whitespace-nowrap focus-visible:outline-offset-[-3px] lg:min-h-11"
              >
                <span
                  data-chip
                  className={cn(
                    "grid h-10 place-items-center rounded-full px-4 text-aura-body font-semibold whitespace-nowrap transition-colors duration-150 lg:h-9 lg:px-3.5 lg:text-aura-sm",
                    selected ? "text-aura-paper" : "text-aura-ink hover:bg-aura-line",
                  )}
                >
                  {side.label[locale]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <button type="button" className={arrowBtn} onClick={() => stepSide(1)} aria-label={t.sides.next}>
        <span className={arrowDisc}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
