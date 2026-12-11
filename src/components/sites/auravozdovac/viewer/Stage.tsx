"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  SIDE_IDS,
  building,
  polygonBox,
  sidesById,
  unitsById,
  type Box,
  type SideId,
} from "@/lib/aura/units";
import { HotspotLayer } from "./HotspotLayer";
import { HotspotTooltip } from "./HotspotTooltip";
import { getReady, load, prefersSaveData, prefetch, readiness } from "./imageCache";
import { BROWSE_W, EDGE, MOBILE_BAR_H, PANEL_W, SHEET_PEEK_VH, HEADER_H } from "./layout";
import { useViewer } from "./ViewerContext";
import { bearingOfSide, useViewerInternals } from "./ViewerProvider";

/* ── geometry ─────────────────────────────────────────────────────────── */

type Rect = { x0: number; y0: number; x1: number; y1: number };
export type FrameLayout = {
  x: number;
  y: number;
  s: number;
  w: number;
  h: number;
  /** x with the focus box centred (no pan). */
  cx: number;
  /** Allowed x range when the focus box is wider than the safe area (mobile pan); equal otherwise. */
  panMin: number;
  panMax: number;
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Cover the stage, but never crop the side's focus box out of the safe area: the scale is
 * the smaller of "cover" and "focus box fits the safe area"; the focus box is centred in
 * the safe area and the frame is clamped so it still covers wherever it is large enough.
 * `minScale` (narrow screens) keeps units big enough to tap; the facade then pans sideways.
 */
function layoutFrame(
  cw: number,
  ch: number,
  w: number,
  h: number,
  focus: Box,
  safe: Rect,
  minScale = 0,
  panX = 0,
): FrameLayout {
  const fw = Math.max((focus[2] - focus[0]) * w, 1);
  const fh = Math.max((focus[3] - focus[1]) * h, 1);
  const cover = Math.max(cw / w, ch / h);
  const fit = Math.min((safe.x1 - safe.x0) / fw, (safe.y1 - safe.y0) / fh);
  const s = Math.max(0.05, Math.min(cover, Math.max(fit, minScale)));
  const W = w * s;
  const H = h * s;
  let cx = (safe.x0 + safe.x1) / 2 - ((focus[0] + focus[2]) / 2) * W;
  let y = (safe.y0 + safe.y1) / 2 - ((focus[1] + focus[3]) / 2) * H;
  if (W >= cw) cx = clamp(cx, cw - W, 0);
  if (H >= ch) y = clamp(y, ch - H, 0);
  let panMin = cx;
  let panMax = cx;
  if (fw * s > safe.x1 - safe.x0 + 1) {
    panMin = Math.min(cx, safe.x1 - focus[2] * W);
    panMax = Math.max(cx, safe.x0 - focus[0] * W);
  }
  const x = clamp(cx + panX, panMin, panMax);
  return { x, y, s, w, h, cx, panMin, panMax };
}

/** Median hotspot height (media px) per side, so narrow screens can zoom to a tappable size. */
const TAP_PX = 44;
const medianUnitHeight: Record<SideId, number> = Object.fromEntries(
  SIDE_IDS.map((id) => {
    const hs = building.units
      .map((u) => u.hotspots[id])
      .filter((p): p is NonNullable<typeof p> => !!p?.length)
      .map((p) => {
        const b = polygonBox(p);
        return (b[3] - b[1]) * sidesById[id].media.height;
      })
      .sort((a, b) => a - b);
    return [id, hs.length ? hs[Math.floor(hs.length / 2)] : 100];
  }),
) as Record<SideId, number>;

/** Shift the frame (no zoom) so a box stays inside the visible region. */
function keepVisible(l: FrameLayout, box: Box, region: Rect, m = 24): FrameLayout {
  const bx0 = l.x + box[0] * l.w * l.s;
  const bx1 = l.x + box[2] * l.w * l.s;
  const by0 = l.y + box[1] * l.h * l.s;
  const by1 = l.y + box[3] * l.h * l.s;
  let dx = 0;
  let dy = 0;
  if (bx1 > region.x1 - m) dx = region.x1 - m - bx1;
  if (bx0 + dx < region.x0 + m) dx = region.x0 + m - bx0;
  if (by1 > region.y1 - m) dy = region.y1 - m - by1;
  if (by0 + dy < region.y0 + m) dy = region.y0 + m - by0;
  return { ...l, x: l.x + dx, y: l.y + dy };
}

/* ── orbit helpers ────────────────────────────────────────────────────── */

const orbit = building.orbit;

function posterOf(id: SideId) {
  return sidesById[id].media.poster;
}

/** Camera bearing at a (fractional) orbit frame, interpolated between side keyframes. */
function bearingAtFrame(f: number): number {
  if (!orbit) return 0;
  const keys = SIDE_IDS.map((id) => [orbit.sideFrame[id], bearingOfSide(id)] as const).sort((a, b) => a[0] - b[0]);
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f0, b0] = keys[i - 1];
    const [f1, b1] = keys[i];
    if (f <= f1) return b0 + ((b1 - b0) * (f - f0)) / Math.max(f1 - f0, 1);
  }
  return keys[keys.length - 1][1];
}

function framesBetween(a: number, b: number): string[] {
  if (!orbit) return [];
  const out: string[] = [];
  const step = a <= b ? 1 : -1;
  for (let i = Math.round(a); i !== Math.round(b) + step; i += step) out.push(orbit.frames[i]);
  return out;
}

/** Frames of the segments next to a side, nearest first (so partial loads already help). */
function framesAround(id: SideId): string[] {
  if (!orbit) return [];
  const i = SIDE_IDS.indexOf(id);
  const here = orbit.sideFrame[id];
  const segs: number[][] = [];
  for (const j of [i + 1, i - 1]) {
    if (j < 0 || j >= SIDE_IDS.length) continue;
    const there = orbit.sideFrame[SIDE_IDS[j]];
    const step = here <= there ? 1 : -1;
    const seg: number[] = [];
    for (let f = here + step; f !== there; f += step) seg.push(f);
    segs.push(seg);
  }
  const order: string[] = [];
  const longest = Math.max(0, ...segs.map((s) => s.length));
  for (let k = 0; k < longest; k++) for (const s of segs) if (k < s.length) order.push(orbit.frames[s[k]]);
  return order;
}

const tween = (target: object, vars: gsap.TweenVars) =>
  new Promise<void>((resolve) => {
    gsap.to(target, { ...vars, onComplete: () => resolve() });
  });

/* ── component ────────────────────────────────────────────────────────── */

export function Stage() {
  const v = useViewer();
  const internals = useViewerInternals();
  const { t, isDesktop, reducedMotion, view, filtersOpen, selectedId, displayedSideId, sideId } = v;

  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLImageElement>(null);
  const fadeRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ambientRef = useRef<HTMLImageElement>(null);

  const [size, setSize] = useState<{ cw: number; ch: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [hotspotsHidden, setHotspotsHidden] = useState(false);
  const [initialPoster] = useState(() => posterOf(displayedSideId));

  const media = sidesById[displayedSideId].media;

  const engine = useRef({
    running: false,
    scrubbing: false,
    displayed: displayedSideId,
    frame: orbit ? orbit.sideFrame[displayedSideId] : 0,
    lastDrawn: -1,
  });
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  /* ── first paint: the SSR'd <img> may finish loading before React hydrates (no onLoad) ── */
  useEffect(() => {
    const img = baseRef.current;
    if (!img) return;
    let live = true;
    const done = () => {
      img
        .decode()
        .catch(() => undefined)
        .then(() => live && setReady(true));
    };
    if (img.complete && img.naturalWidth > 0) done();
    else img.addEventListener("load", done, { once: true });
    return () => {
      live = false;
      img.removeEventListener("load", done);
    };
  }, []);

  /* ── size ── */
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const r = entry.contentRect;
      setSize({ cw: r.width, ch: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ── frame placement (cover + safe area + keep the selected unit visible) ── */
  const browseOpen = isDesktop && (view === "lista" || filtersOpen);
  const panelOpen = !!selectedId;
  // Sideways pan of the facade on narrow screens; resets when the side changes.
  const [pan, setPan] = useState<{ side: SideId; x: number }>({ side: displayedSideId, x: 0 });
  const panX = pan.side === displayedSideId ? pan.x : 0;

  const layout = useMemo<FrameLayout | null>(() => {
    if (!size) return null;
    const { cw, ch } = size;
    const side = sidesById[displayedSideId];
    const safe: Rect = isDesktop
      ? {
          x0: 24 + (browseOpen ? BROWSE_W + EDGE : 0),
          y0: 16,
          x1: cw - 24,
          y1: ch - 84,
        }
      : { x0: 12, y0: 56, x1: cw - 12, y1: ch - MOBILE_BAR_H - 12 };
    const minScale = isDesktop ? 0 : TAP_PX / medianUnitHeight[displayedSideId];
    let l = layoutFrame(cw, ch, side.media.width, side.media.height, side.focus, safe, minScale, panX);
    const unit = selectedId ? unitsById.get(selectedId) : undefined;
    const poly = unit?.hotspots[displayedSideId];
    if (panelOpen && poly) {
      const region: Rect = isDesktop
        ? { x0: safe.x0, y0: 16, x1: cw - (PANEL_W + 2 * EDGE), y1: ch - 76 }
        : {
            x0: 0,
            y0: 48,
            x1: cw,
            y1: (ch + HEADER_H) * (1 - SHEET_PEEK_VH / 100) - HEADER_H,
          };
      l = keepVisible(l, polygonBox(poly), region);
    }
    return l;
  }, [size, displayedSideId, isDesktop, browseOpen, panelOpen, selectedId, panX]);

  const placedOnce = useRef(false);
  const lastSize = useRef<string>("");
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el || !layout || !size) return;
    const sizeKey = `${size.cw}x${size.ch}`;
    const resized = sizeKey !== lastSize.current;
    lastSize.current = sizeKey;
    const vars = { x: layout.x, y: layout.y, scale: layout.s, transformOrigin: "0 0" };
    if (!placedOnce.current || resized || reducedRef.current || engine.current.scrubbing) {
      gsap.set(el, vars);
      placedOnce.current = true;
    } else {
      gsap.to(el, { ...vars, duration: 0.6, ease: "power3.out", overwrite: "auto" });
    }
  }, [layout, size]);

  /* ── drawing ── */
  const draw = useCallback((index: number) => {
    const canvas = canvasRef.current;
    if (!orbit || !canvas) return;
    const i = clamp(Math.round(index), 0, orbit.frames.length - 1);
    if (i === engine.current.lastDrawn) return;
    // nearest decoded frame (search outward a few frames)
    let img: HTMLImageElement | null = null;
    for (let d = 0; d < 8 && !img; d++) {
      img = getReady(orbit.frames[clamp(i - d, 0, orbit.frames.length - 1)]) ?? getReady(orbit.frames[clamp(i + d, 0, orbit.frames.length - 1)]);
    }
    if (!img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    engine.current.lastDrawn = i;
  }, []);

  /** Point the idle <img> at a side's still and wait until it can paint. */
  const swapBase = useCallback(async (id: SideId) => {
    const base = baseRef.current;
    const amb = ambientRef.current;
    if (!base) return;
    const url = posterOf(id);
    if (base.getAttribute("src") !== url) {
      base.src = url;
      await base.decode().catch(() => undefined);
    }
    if (amb && amb.getAttribute("src") !== url) amb.src = url;
  }, []);

  /* ── transitions ── */
  const playFrames = useCallback(
    async (to: SideId) => {
      if (!orbit) return;
      const canvas = canvasRef.current!;
      const from = engine.current.frame;
      const target = orbit.sideFrame[to];
      engine.current.lastDrawn = -1;
      draw(from);
      gsap.set(canvas, { opacity: 1 });
      const n = Math.abs(target - from);
      const state = { f: from };
      await tween(state, {
        f: target,
        duration: Math.min(1.8, 0.55 + n * 0.016),
        ease: "power2.inOut",
        onUpdate: () => {
          draw(state.f);
          internals.setBearing(bearingAtFrame(state.f));
        },
      });
      engine.current.frame = target;
      await swapBase(to);
      gsap.set(canvas, { opacity: 0 });
    },
    [draw, internals, swapBase],
  );

  const crossfade = useCallback(
    async (from: SideId, to: SideId, dir: 1 | -1, quick: boolean) => {
      const base = baseRef.current!;
      const fade = fadeRef.current!;
      const url = posterOf(to);
      await load(url).catch(() => undefined);
      fade.src = url;
      await fade.decode().catch(() => undefined);
      const duration = quick ? 0.15 : 0.7;
      const parallax = !quick;
      gsap.set(fade, { opacity: 0, xPercent: parallax ? dir * 4 : 0, scale: parallax ? 1.03 : 1 });
      const b1 = bearingOfSide(from);
      const b2raw = bearingOfSide(to);
      const b2 = dir === 1 ? b1 - ((b1 - b2raw + 360) % 360) : b1 + ((b2raw - b1 + 360) % 360);
      const bearing = { b: b1 };
      const tl = gsap.timeline();
      tl.to(fade, { opacity: 1, xPercent: 0, scale: 1, duration, ease: "power2.inOut" }, 0);
      if (parallax) tl.to(base, { xPercent: -dir * 4, duration, ease: "power2.inOut" }, 0);
      tl.to(bearing, { b: b2, duration, ease: "power2.inOut", onUpdate: () => internals.setBearing(bearing.b) }, 0);
      await tl.then();
      await swapBase(to);
      gsap.set(base, { xPercent: 0 });
      gsap.set(fade, { opacity: 0 });
      internals.setBearing(((b2 % 360) + 360) % 360);
      if (orbit) engine.current.frame = orbit.sideFrame[to];
    },
    [internals, swapBase],
  );

  const transition = useCallback(
    async (from: SideId, to: SideId, wrap: boolean) => {
      const fi = SIDE_IDS.indexOf(from);
      const ti = SIDE_IDS.indexOf(to);
      const dir: 1 | -1 = wrap ? (ti < fi ? 1 : -1) : ti > fi ? 1 : -1;
      if (reducedRef.current) return crossfade(from, to, dir, true);
      if (orbit && !wrap) {
        const urls = framesBetween(engine.current.frame, orbit.sideFrame[to]);
        if (readiness(urls) >= 0.85) return playFrames(to);
        prefetch(urls);
      }
      return crossfade(from, to, dir, false);
    },
    [crossfade, playFrames],
  );

  const run = useCallback(async () => {
    const e = engine.current;
    if (e.running || e.scrubbing) return;
    if (internals.targetSideRef.current === e.displayed) return;
    e.running = true;
    internals.setTransitioning(true);
    setHotspotsHidden(true);
    try {
      while (internals.targetSideRef.current !== e.displayed) {
        const to = internals.targetSideRef.current;
        const wrap = internals.wrapIntentRef.current;
        internals.wrapIntentRef.current = false;
        await transition(e.displayed, to, wrap);
        e.displayed = to;
        internals.setDisplayedSide(to);
      }
    } finally {
      e.running = false;
      internals.setTransitioning(false);
      setHotspotsHidden(false);
      if (!prefersSaveData()) prefetch(framesAround(e.displayed));
    }
  }, [internals, transition]);

  useEffect(() => {
    void run();
  }, [sideId, run]);

  /* ── preload: all side stills first, then the frames around the current side ── */
  useEffect(() => {
    const posters = building.sides.map((s) => s.media.poster);
    Promise.all(posters.map((p) => load(p).catch(() => undefined))).then(() => {
      if (!prefersSaveData()) prefetch(framesAround(engine.current.displayed));
    });
  }, []);

  /* ── input: keyboard ── */
  const { stepSide, goToSide } = v;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const el = e.target as HTMLElement | null;
      if (el && (el.closest("input, select, textarea, [contenteditable='true'], [role='slider'], [role='switch']") || el.isContentEditable)) return;
      if (document.querySelector("dialog[open], [aria-modal='true'][data-open='true']")) return;
      e.preventDefault();
      stepSide(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepSide]);

  /* ── input: wheel / trackpad (one step per gesture, inertia ignored) ── */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let acc = 0;
    let last = 0;
    let locked = false;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch-zoom
      e.preventDefault();
      const now = performance.now();
      if (now - last > 220) {
        acc = 0;
        locked = false;
      }
      last = now;
      if (locked) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      acc += d * (e.deltaMode === 1 ? 16 : 1);
      if (Math.abs(acc) >= 60) {
        locked = true;
        if (!engine.current.running && !engine.current.scrubbing) stepSide(acc > 0 ? 1 : -1);
        acc = 0;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [stepSide]);

  /* ── input: drag / swipe (scrubs the orbit, or rubber-bands where there are no frames) ── */
  const drag = useRef<{
    id: number;
    x0: number;
    y0: number;
    lastX: number;
    lastT: number;
    vx: number;
    active: boolean;
    mode: "pan" | "scrub" | "rubber" | null;
    /** Frame x at drag start, and the current panned x. */
    startX: number;
    panX: number;
    dir: 1 | -1;
    progress: number;
    neighbor: SideId | null;
  } | null>(null);
  const suppressClick = useRef(false);
  const layoutRef = useRef<FrameLayout | null>(null);
  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  const neighborOf = (side: SideId, dir: 1 | -1): { id: SideId; wraps: boolean } => {
    const i = SIDE_IDS.indexOf(side);
    const j = (i + dir + SIDE_IDS.length) % SIDE_IDS.length;
    return { id: SIDE_IDS[j], wraps: (dir === 1 && j < i) || (dir === -1 && j > i) };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || engine.current.running) return;
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
      active: false,
      mode: null,
      startX: layoutRef.current?.x ?? 0,
      panX: layoutRef.current?.x ?? 0,
      dir: 1,
      progress: 0,
      neighbor: null,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !size) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    const now = performance.now();
    d.vx = (e.clientX - d.lastX) / Math.max(now - d.lastT, 1);
    d.lastX = e.clientX;
    d.lastT = now;
    if (!d.active) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      if (engine.current.running) {
        drag.current = null;
        return;
      }
      d.active = true;
      engine.current.scrubbing = true;
      containerRef.current?.setPointerCapture(e.pointerId);
    }
    const frame = frameRef.current;
    const l = layoutRef.current;

    // 1) Pan along a facade wider than the screen; only the overscroll turns the building.
    let rot = dx;
    if (l && l.panMax - l.panMin > 1) {
      const want = d.startX + dx;
      const x = clamp(want, l.panMin, l.panMax);
      d.panX = x;
      const over = want - x;
      if (d.mode === null || d.mode === "pan") {
        if (Math.abs(over) < 24) {
          d.mode = "pan";
          if (frame) gsap.set(frame, { x });
          return;
        }
      }
      rot = Math.abs(over) < 24 ? 0 : over - Math.sign(over) * 24;
    }

    // 2) Turn the building: scrub the orbit frames, or rubber-band where there are none.
    if (d.mode !== "scrub" && d.mode !== "rubber") {
      setHotspotsHidden(true);
      v.hoverUnit(null);
    }
    const dir: 1 | -1 = rot < 0 ? 1 : -1; // dragging left walks the camera to the next side
    const n = neighborOf(engine.current.displayed, dir);
    const canScrub = !!orbit && !n.wraps && !reducedRef.current;
    d.dir = dir;
    d.neighbor = n.id;
    d.mode = canScrub ? "scrub" : "rubber";
    d.progress = clamp(Math.abs(rot) / (size.cw * 0.55), 0, 1);
    if (d.mode === "scrub" && orbit) {
      if (frame && l) gsap.set(frame, { x: d.panX });
      const fa = orbit.sideFrame[engine.current.displayed];
      const fb = orbit.sideFrame[n.id];
      const f = fa + (fb - fa) * d.progress;
      gsap.set(canvasRef.current, { opacity: 1 });
      draw(f);
      engine.current.frame = f;
      internals.setBearing(bearingAtFrame(f));
    } else if (frame && l) {
      gsap.set(canvasRef.current, { opacity: 0 });
      gsap.set(frame, { x: d.panX + clamp(rot * 0.2, -48, 48) });
    }
  };

  const endDrag = async (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !d.active) return;
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 0);
    const l0 = layoutRef.current;
    if (d.mode === "pan") {
      engine.current.scrubbing = false;
      if (l0) setPan({ side: engine.current.displayed, x: d.panX - l0.cx });
      return;
    }
    if (l0 && l0.panMax - l0.panMin > 1) setPan({ side: engine.current.displayed, x: d.panX - l0.cx });
    const fling = Math.abs(d.vx) > 0.45 && Math.sign(-d.vx) === d.dir;
    const commit = !cancelled && d.neighbor !== null && (d.progress > 0.3 || fling);
    const frame = frameRef.current;
    const l = layoutRef.current;
    if (d.mode === "scrub" && orbit) {
      if (commit && d.neighbor) {
        engine.current.scrubbing = false;
        goToSide(d.neighbor); // run() continues from the scrubbed frame
        return;
      }
      const back = { f: engine.current.frame };
      await tween(back, {
        f: orbit.sideFrame[engine.current.displayed],
        duration: 0.35,
        ease: "power2.out",
        onUpdate: () => {
          draw(back.f);
          internals.setBearing(bearingAtFrame(back.f));
        },
      });
      engine.current.frame = orbit.sideFrame[engine.current.displayed];
      gsap.set(canvasRef.current, { opacity: 0 });
    } else {
      if (frame && l) gsap.to(frame, { x: d.panX, duration: 0.35, ease: "power3.out" });
      if (commit) {
        engine.current.scrubbing = false;
        stepSide(d.dir);
        return;
      }
    }
    engine.current.scrubbing = false;
    setHotspotsHidden(false);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressClick.current = false;
    }
  };

  const onBackgroundClick = (e: React.MouseEvent) => {
    // A click on empty stage (not a unit) on mobile clears the hover state only.
    if (e.target === e.currentTarget) v.hoverUnit(null);
  };

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-aura-paper select-none [touch-action:pan-y_pinch-zoom]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => void endDrag(e, false)}
      onPointerCancel={(e) => void endDrag(e, true)}
      onClickCapture={onClickCapture}
      onClick={onBackgroundClick}
      aria-roledescription={t.sides.group}
    >
      {/* Ambient: the same still, blurred, fills whatever the frame does not cover. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ambientRef}
        src={initialPoster}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-[0.55] saturate-[0.85]"
      />

      <div
        ref={frameRef}
        className={`absolute left-0 top-0 will-change-transform transition-opacity duration-300 ease-out ${ready ? "opacity-100" : "opacity-0"}`}
        style={{ width: media.width, height: media.height }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={baseRef}
          src={initialPoster}
          alt={`${building.name}, ${sidesById[displayedSideId].label[v.locale]}`}
          width={media.width}
          height={media.height}
          draggable={false}
          className="absolute inset-0 h-full w-full"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={fadeRef} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full opacity-0" />
        {orbit && (
          <canvas
            ref={canvasRef}
            width={orbit.width}
            height={orbit.height}
            aria-hidden="true"
            className="absolute inset-0 h-full w-full opacity-0"
          />
        )}
        <HotspotLayer
          side={displayedSideId}
          width={media.width}
          height={media.height}
          hidden={hotspotsHidden || v.isTransitioning}
        />
      </div>

      {!ready && (
        <p className="absolute inset-0 grid place-items-center text-aura-md text-aura-ink-muted" role="status">
          {t.loading}
        </p>
      )}

      <HotspotTooltip
        layout={layout}
        hidden={hotspotsHidden || v.isTransitioning}
        containerWidth={size?.cw ?? 0}
      />
    </div>
  );
}

