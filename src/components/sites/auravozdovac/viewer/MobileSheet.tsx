"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { UI_MOTION } from "@/lib/aura/motion";
import { useWordReplay } from "@/hooks/useWordReplay";
import { cn } from "@/lib/utils";
import { HEADER_H } from "./layout";
import { useViewer } from "./ViewerContext";

/** Phones held sideways: the sheet docks to the right instead of covering the building. */
export const PHONE_LANDSCAPE_MQ = "(orientation: landscape) and (max-height: 32rem)";

export function usePhoneLandscape(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(PHONE_LANDSCAPE_MQ);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(PHONE_LANDSCAPE_MQ).matches,
    () => false,
  );
}

type Snap = "peek" | "full";
const DRAG_TAP_PX = 8;
const FLICK_PX_PER_MS = 0.55;

/**
 * The mobile sheet the viewer uses for a floor and for a unit (DESIGN.md › Mobile viewer).
 * - Portrait: bottom sheet, two stops (peek / full), a drag handle with words, "Zatvori".
 *   At peek an upward swipe on the content opens it fully; a downward drag closes it.
 * - Phone landscape: docked right, full height, the stage re-fits to the left.
 * - The back gesture closes it: callers open it through the provider (history entry) and
 *   `onClose` goes back through the same path.
 * - Non-modal region: focus moves to the element marked `data-sheet-heading` on open and
 *   returns to the opener on close; Escape closes.
 * Reports the area it covers (useViewer().reportInset) so the building stays visible above it.
 */
export function MobileSheet({
  open,
  onClose,
  label,
  header,
  children,
  contentKey,
  insetKey,
  peek = 0.52,
  className,
}: {
  open: boolean;
  onClose: () => void;
  /** Accessible name of the region. */
  label: string;
  /** Left part of the header row (title); "Zatvori" is added on the right. */
  header: ReactNode;
  children: ReactNode;
  /** Changing it resets the body scroll and cross-fades the content (e.g. the unit id). */
  contentKey?: string | number | null;
  /** Key under which the covered area is reported to the stage. */
  insetKey: string;
  /** Visible share of the viewport height at the peek stop. */
  peek?: number;
  className?: string;
}) {
  const { t, reducedMotion, reportInset } = useViewer();
  const side = usePhoneLandscape();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [snap, setSnapState] = useState<Snap>("peek");
  const snapRef = useRef<Snap>("peek");
  const wasOpenRef = useRef(false);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const drag = useRef<{ startY: number; startTy: number; lastY: number; lastT: number; vy: number; moved: boolean } | null>(
    null,
  );
  // Keep the content while the sheet animates out.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const setSnap = useCallback((s: Snap) => {
    snapRef.current = s;
    setSnapState(s);
  }, []);

  /** translateY for each stop (portrait). */
  const stops = useCallback(() => {
    const el = rootRef.current;
    const h = el ? el.offsetHeight : window.innerHeight * 0.9;
    const visiblePeek = Math.min(h, Math.round(window.innerHeight * peek));
    return { full: 0, peek: h - visiblePeek, hidden: h + 8, visiblePeek };
  }, [peek]);

  // Tweens created from handlers go through contextSafe, so they die with the component.
  const { contextSafe } = useGSAP({ scope: rootRef });

  const moveTo = useCallback(
    (to: Snap | "hidden", onDone?: () => void) =>
      contextSafe(() => {
        const el = rootRef.current;
        if (!el) return;
        const s = stops();
        const prop = side ? { x: to === "hidden" ? el.offsetWidth + 8 : 0, y: 0 } : { y: s[to], x: 0 };
        if (reducedMotion) {
          gsap.killTweensOf(el);
          gsap.set(el, prop);
          onDone?.();
          return;
        }
        gsap.to(el, {
          ...prop,
          ...(to === "hidden" ? UI_MOTION.panelOut : UI_MOTION.panelIn),
          overwrite: true,
          onComplete: onDone,
        });
      })(),
    [contextSafe, side, stops, reducedMotion],
  );

  // A StrictMode remount reverts the context (inline transform and visibility are gone): start over.
  useEffect(
    () => () => {
      wasOpenRef.current = false;
    },
    [],
  );

  /* ── open / close ── */
  useGSAP(
    () => {
      const el = rootRef.current;
      if (!el) return;
      const wasOpen = wasOpenRef.current;
      wasOpenRef.current = open;
      if (open && !wasOpen) {
        setSnap("peek");
        const s = stops();
        gsap.set(el, { visibility: "visible" });
        if (reducedMotion) {
          gsap.killTweensOf(el);
          gsap.set(el, side ? { x: 0, y: 0 } : { x: 0, y: s.peek });
        } else if (side) {
          gsap.fromTo(el, { x: el.offsetWidth + 8, y: 0 }, { x: 0, ...UI_MOTION.panelIn, overwrite: true });
        } else {
          gsap.fromTo(el, { y: s.hidden, x: 0 }, { y: s.peek, ...UI_MOTION.panelIn, overwrite: true });
        }
      } else if (!open && wasOpen) {
        moveTo("hidden", () => {
          gsap.set(el, { visibility: "hidden" });
          setMounted(false);
        });
      } else if (open) {
        // Orientation changed while open: settle on the current stop.
        gsap.killTweensOf(el);
        gsap.set(el, side ? { visibility: "visible", x: 0, y: 0 } : { visibility: "visible", x: 0, y: stops()[snapRef.current] });
      }
    },
    { scope: rootRef, dependencies: [open, side, stops, moveTo, setSnap, reducedMotion] },
  );

  // Header (title, subtitle) arrives word by word on open and when the content changes in place
  // (the floor sheet steps floors). The rows below are live data: never replayed.
  useWordReplay(headerRef, { active: open, deps: [contentKey], preset: "auto" });

  /* ── report the covered area to the stage ── */
  useEffect(() => {
    if (!open) {
      reportInset(insetKey, "bottom", null);
      reportInset(`${insetKey}-side`, "right", null);
      return;
    }
    const measure = () => {
      const el = rootRef.current;
      if (!el) return;
      if (side) {
        reportInset(insetKey, "bottom", null);
        reportInset(`${insetKey}-side`, "right", el.offsetWidth + 8);
      } else {
        reportInset(`${insetKey}-side`, "right", null);
        reportInset(insetKey, "bottom", stops().visiblePeek);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      reportInset(insetKey, "bottom", null);
      reportInset(`${insetKey}-side`, "right", null);
    };
  }, [open, side, insetKey, reportInset, stops]);

  /* ── focus: to the heading on open, back to the opener on close ── */
  useEffect(() => {
    if (!open) {
      const back = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (back && back.isConnected) back.focus({ preventScroll: true });
      return;
    }
    const active = document.activeElement;
    if (!restoreFocusRef.current && active instanceof HTMLElement && active !== document.body && !rootRef.current?.contains(active)) {
      restoreFocusRef.current = active;
    }
    rootRef.current?.querySelector<HTMLElement>("[data-sheet-heading]")?.focus({ preventScroll: true });
  }, [open, contentKey]);

  /* ── content swap ── */
  const lastKey = useRef(contentKey);
  useGSAP(
    () => {
      const body = bodyRef.current;
      if (!body || contentKey === lastKey.current) return;
      lastKey.current = contentKey;
      body.scrollTop = 0;
      if (!reducedMotion) gsap.fromTo(body, { opacity: 0 }, { opacity: 1, ...UI_MOTION.rowFade, overwrite: true });
    },
    { scope: rootRef, dependencies: [contentKey, reducedMotion] },
  );

  /* ── Escape ── */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector("dialog[open]")) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  /* ── drag (portrait): handle + header row ── */
  function onDragDown(e: ReactPointerEvent<HTMLElement>) {
    if (side || (e.target as HTMLElement).closest("[data-no-drag]")) return;
    const el = rootRef.current;
    if (!el) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gsap.killTweensOf(el);
    drag.current = { startY: e.clientY, startTy: Number(gsap.getProperty(el, "y")), lastY: e.clientY, lastT: e.timeStamp, vy: 0, moved: false };
  }
  function onDragMove(e: ReactPointerEvent<HTMLElement>) {
    const d = drag.current;
    const el = rootRef.current;
    if (!d || !el) return;
    const dy = e.clientY - d.startY;
    if (Math.abs(dy) > DRAG_TAP_PX) d.moved = true;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.vy = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    if (!d.moved) return;
    const s = stops();
    gsap.set(el, { y: Math.min(Math.max(d.startTy + dy, s.full), s.hidden) });
  }
  function onDragUp(e: ReactPointerEvent<HTMLElement>, tapToggles: boolean) {
    const d = drag.current;
    const el = rootRef.current;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d || !el) return;
    if (!d.moved) {
      if (tapToggles) toggle();
      return;
    }
    const s = stops();
    const y = Number(gsap.getProperty(el, "y"));
    let target: Snap | "hidden";
    if (d.vy > FLICK_PX_PER_MS) target = snapRef.current === "full" ? "peek" : "hidden";
    else if (d.vy < -FLICK_PX_PER_MS) target = "full";
    else if (y > s.peek + (s.hidden - s.peek) * 0.3) target = "hidden";
    else target = Math.abs(y - s.full) < Math.abs(y - s.peek) ? "full" : "peek";
    if (target === "hidden") onClose();
    else {
      setSnap(target);
      moveTo(target);
    }
  }
  function toggle() {
    const next: Snap = snapRef.current === "peek" ? "full" : "peek";
    setSnap(next);
    moveTo(next);
  }

  /* At peek, an upward swipe on the content opens the sheet fully instead of scrolling. */
  const bodySwipe = useRef<{ y: number } | null>(null);
  function onBodyDown(e: ReactPointerEvent<HTMLDivElement>) {
    bodySwipe.current = !side && snapRef.current === "peek" ? { y: e.clientY } : null;
  }
  function onBodyMove(e: ReactPointerEvent<HTMLDivElement>) {
    const b = bodySwipe.current;
    if (!b) return;
    if (e.clientY - b.y < -24) {
      bodySwipe.current = null;
      setSnap("full");
      moveTo("full");
    } else if (e.clientY - b.y > 40 && (bodyRef.current?.scrollTop ?? 0) <= 0) {
      bodySwipe.current = null;
      onClose();
    }
  }

  const full = side || snap === "full";

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={label}
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "invisible absolute z-40 flex flex-col overflow-hidden border-aura-line bg-aura-surface font-aura-ui text-aura-ink",
        side
          ? "bottom-0 right-0 w-[min(26.25rem,50vw)] border-l pr-[env(safe-area-inset-right)]"
          : "inset-x-0 bottom-0 h-[92dvh] rounded-t-aura-panel border border-b-0 shadow-[0_-12px_32px_rgb(0_0_0/0.35)]",
        className,
      )}
      style={side ? { top: HEADER_H } : undefined}
    >
      {!side && (
        <button
          type="button"
          onPointerDown={onDragDown}
          onPointerMove={onDragMove}
          onPointerUp={(e) => onDragUp(e, true)}
          onPointerCancel={(e) => onDragUp(e, false)}
          aria-expanded={snap === "full"}
          className="flex min-h-12 w-full shrink-0 cursor-grab touch-none flex-col items-center justify-center gap-1 pt-2 text-aura-label text-aura-ink-muted active:cursor-grabbing"
        >
          <span className="h-1.5 w-12 rounded-full bg-aura-line-strong" aria-hidden="true" />
          <span className="flex items-center gap-1">
            {snap === "full" ? (
              <ChevronDown className="size-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="size-4" aria-hidden="true" />
            )}
            {snap === "full" ? t.mobile.sheet.collapse : t.mobile.sheet.expand}
          </span>
        </button>
      )}

      <div
        ref={headerRef}
        className={cn("flex shrink-0 items-start gap-3 px-5 pb-3", side ? "pt-4" : "touch-none pt-1")}
        onPointerDown={onDragDown}
        onPointerMove={onDragMove}
        onPointerUp={(e) => onDragUp(e, false)}
        onPointerCancel={(e) => onDragUp(e, false)}
      >
        <div className="min-w-0 flex-1">{mounted ? header : null}</div>
        <button
          type="button"
          data-no-drag
          data-replay="off"
          onClick={onClose}
          className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-aura-control border border-aura-line-strong px-4 text-aura-body font-semibold text-aura-ink transition-[background-color,transform] duration-150 active:scale-[0.97] active:bg-aura-surface-2"
        >
          <X className="size-5" aria-hidden="true" />
          {t.mobile.sheet.close}
        </button>
      </div>

      <div
        ref={bodyRef}
        onPointerDown={onBodyDown}
        onPointerMove={onBodyMove}
        onPointerUp={() => (bodySwipe.current = null)}
        onPointerCancel={() => (bodySwipe.current = null)}
        className={cn(
          "min-h-0 flex-1 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]",
          // At peek the content does not scroll: pointer events stay ours, so an upward swipe opens it.
          full ? "overflow-y-auto overscroll-contain [touch-action:pan-y]" : "touch-none overflow-hidden",
        )}
      >
        {mounted ? children : null}
      </div>
    </div>
  );
}
