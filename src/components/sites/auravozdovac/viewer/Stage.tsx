"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  SIDE_IDS,
  building,
  polygonBox,
  sidesById,
  unitsById,
  unitsOnSide,
  type Box,
  type Point,
  type SideId,
} from "@/lib/aura/units";
import { FloorMarkers, type MarkerArea } from "./FloorMarkers";
import { HotspotLayer } from "./HotspotLayer";
import { HotspotTooltip } from "./HotspotTooltip";
import { getReady, load, prefersSaveData, prefetch, readiness } from "./imageCache";
import { BROWSE_W, EDGE, HEADER_H, PANEL_W } from "./layout";
import { frameUrl, frameUsable, posterUrl, stillSizes, stillSrcSet } from "./media";
import { useViewer, type InsetEdge } from "./ViewerContext";
import { bearingOfSide, useViewerInternals } from "./ViewerProvider";

/* ── geometry ─────────────────────────────────────────────────────────── */

type Rect = { x0: number; y0: number; x1: number; y1: number };
export type FrameLayout = {
  x: number;
  y: number;
  s: number;
  w: number;
  h: number;
  /** x with the focus box centred. */
  cx: number;
  /** Kept for the tooltip contract; equal to x (the facade is never panned at rest). */
  panMin: number;
  panMax: number;
};
type Zoom = { side: SideId; x: number; y: number; s: number };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Desktop: cover the stage, but never crop the side's focus box out of the safe area: the
 * scale is the smaller of "cover" and "focus box fits the safe area"; the focus box is
 * centred in the safe area and the frame is clamped so it still covers wherever it can.
 */
function coverFrame(cw: number, ch: number, w: number, h: number, focus: Box, safe: Rect): FrameLayout {
  const fw = Math.max((focus[2] - focus[0]) * w, 1);
  const fh = Math.max((focus[3] - focus[1]) * h, 1);
  const cover = Math.max(cw / w, ch / h);
  const fit = Math.min((safe.x1 - safe.x0) / fw, (safe.y1 - safe.y0) / fh);
  const s = Math.max(0.05, Math.min(cover, fit));
  const W = w * s;
  const H = h * s;
  let x = (safe.x0 + safe.x1) / 2 - ((focus[0] + focus[2]) / 2) * W;
  let y = (safe.y0 + safe.y1) / 2 - ((focus[1] + focus[3]) / 2) * H;
  if (W >= cw) x = clamp(x, cw - W, 0);
  if (H >= ch) y = clamp(y, ch - H, 0);
  return { x, y, s, w, h, cx: x, panMin: x, panMax: x };
}

/** Phones: the whole facade (focus box) fits the free area, centred; the rest is paper. */
function fitFrame(w: number, h: number, focus: Box, safe: Rect): FrameLayout {
  const fw = Math.max((focus[2] - focus[0]) * w, 1);
  const fh = Math.max((focus[3] - focus[1]) * h, 1);
  const s = Math.max(0.05, Math.min((safe.x1 - safe.x0) / fw, (safe.y1 - safe.y0) / fh));
  const x = (safe.x0 + safe.x1) / 2 - ((focus[0] + focus[2]) / 2) * w * s;
  const y = (safe.y0 + safe.y1) / 2 - ((focus[1] + focus[3]) / 2) * h * s;
  return { x, y, s, w, h, cx: x, panMin: x, panMax: x };
}

/** Zoomed in: keep the facade's edges from coming inside the free area (no empty pan). */
function clampZoom(z: { x: number; y: number; s: number }, w: number, h: number, focus: Box, safe: Rect) {
  const W = w * z.s;
  const H = h * z.s;
  const [fx0, fy0, fx1, fy1] = [focus[0] * W, focus[1] * H, focus[2] * W, focus[3] * H];
  const x =
    fx1 - fx0 > safe.x1 - safe.x0 ? clamp(z.x, safe.x1 - fx1, safe.x0 - fx0) : (safe.x0 + safe.x1) / 2 - (fx0 + fx1) / 2;
  const y =
    fy1 - fy0 > safe.y1 - safe.y0 ? clamp(z.y, safe.y1 - fy1, safe.y0 - fy0) : (safe.y0 + safe.y1) / 2 - (fy0 + fy1) / 2;
  return { x, y };
}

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

/** Phones frame the units themselves (tight), so the narrow side shows larger than the wide one. */
const phoneFocus: Record<SideId, Box> = Object.fromEntries(
  SIDE_IDS.map((id) => {
    const boxes = unitsOnSide(id).map((u) => polygonBox(u.hotspots[id]!));
    if (!boxes.length) return [id, sidesById[id].focus];
    const b: Box = [
      Math.min(...boxes.map((x) => x[0])),
      Math.min(...boxes.map((x) => x[1])),
      Math.max(...boxes.map((x) => x[2])),
      Math.max(...boxes.map((x) => x[3])),
    ];
    return [id, [Math.max(0, b[0] - 0.02), Math.max(0, b[1] - 0.03), Math.min(1, b[2] + 0.02), Math.min(1, b[3] + 0.03)]];
  }),
) as Record<SideId, Box>;

/** Chrome insets in stage px (viewport px → stage px: the stage starts under the header). */
function phoneInsets(insets: Record<string, { edge: InsetEdge; px: number }>) {
  let top = HEADER_H;
  let bottom = 0;
  let right = 0;
  for (const { edge, px } of Object.values(insets)) {
    if (edge === "top") top = Math.max(top, px);
    else if (edge === "bottom") bottom = Math.max(bottom, px);
    else right = Math.max(right, px);
  }
  return { top: top - HEADER_H, bottom, right };
}

/** Room kept free right of the facade on phones for the floor markers (FloorMarkers). */
const MARKER_GUTTER = 50;

/** Free area of the stage on phones, from the chrome insets, minus the floor-marker gutter. */
function phoneSafe(cw: number, ch: number, insets: Record<string, { edge: InsetEdge; px: number }>): Rect {
  const { top, bottom, right } = phoneInsets(insets);
  const r: Rect = {
    x0: 12,
    y0: Math.max(8, top + 8),
    x1: cw - Math.max(12, right + 8) - MARKER_GUTTER,
    y1: ch - Math.max(8, bottom + 8),
  };
  // Never collapse: with almost no room left, fall back to the whole stage.
  if (r.x1 - r.x0 < 120 || r.y1 - r.y0 < 80) return { x0: 8, y0: 8, x1: cw - 8, y1: ch - 8 };
  return r;
}

/* ── hit testing (phones: generous taps) ──────────────────────────────── */

const TAP_TOLERANCE_PX = 28;

function insidePolygon(x: number, y: number, pts: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi) inside = !inside;
  }
  return inside;
}

function distToPolygon(x: number, y: number, pts: [number, number][]): number {
  let best = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    best = Math.min(best, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return best;
}

/** The unit under a stage point: inside a polygon, else the nearest within the tolerance. */
function unitAt(px: number, py: number, side: SideId, l: FrameLayout, preferFloor: number | null): string | null {
  const toScreen = (p: Point): [number, number] => [l.x + p[0] * l.w * l.s, l.y + p[1] * l.h * l.s];
  let hit: { id: string; d: number; floor: number } | null = null;
  for (const u of unitsOnSide(side)) {
    const pts = u.hotspots[side]!.map(toScreen);
    const d = insidePolygon(px, py, pts) ? 0 : distToPolygon(px, py, pts);
    if (d > TAP_TOLERANCE_PX) continue;
    const better =
      !hit || d < hit.d - 6 || (Math.abs(d - hit.d) <= 6 && preferFloor !== null && u.floor === preferFloor && hit.floor !== preferFloor);
    if (better) hit = { id: u.id, d, floor: u.floor };
  }
  return hit?.id ?? null;
}

/* ── orbit helpers ────────────────────────────────────────────────────── */

const orbit = building.orbit;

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
  for (let i = Math.round(a); i !== Math.round(b) + step; i += step) if (frameUsable(i)) out.push(frameUrl(i));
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
    for (let f = here + step; f !== there; f += step) if (frameUsable(f)) seg.push(f);
    segs.push(seg);
  }
  const order: string[] = [];
  const longest = Math.max(0, ...segs.map((s) => s.length));
  for (let k = 0; k < longest; k++) for (const s of segs) if (k < s.length) order.push(frameUrl(s[k]));
  return order;
}

const tween = (target: object, vars: gsap.TweenVars) =>
  new Promise<void>((resolve) => {
    gsap.to(target, { ...vars, onComplete: () => resolve() });
  });

/** A light haptic tick when a side snaps (Android; iOS has no vibrate). */
function tick(reduced: boolean) {
  try {
    if (!reduced && window.matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(8);
  } catch {
    /* unsupported */
  }
}

type Gesture =
  | { kind: "pending"; id: number; x0: number; y0: number; t0: number; type: string }
  | { kind: "none"; id: number }
  | {
      kind: "rotate";
      id: number;
      x0: number;
      lastX: number;
      lastT: number;
      vx: number;
      mode: "scrub" | "rubber";
      dir: 1 | -1;
      progress: number;
      neighbor: SideId | null;
      from: FrameLayout;
    }
  | { kind: "pan"; id: number; x0: number; y0: number; start: { x: number; y: number; s: number } }
  | { kind: "pinch"; d0: number; mx0: number; my0: number; start: { x: number; y: number; s: number } };

/* ── component ────────────────────────────────────────────────────────── */

export function Stage() {
  const v = useViewer();
  const internals = useViewerInternals();
  const { t, isDesktop, reducedMotion, view, filtersOpen, selectedId, displayedSideId, sideId, floorSheet } = v;

  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLImageElement>(null);
  const fadeRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ambientRef = useRef<HTMLImageElement>(null);

  const [size, setSize] = useState<{ cw: number; ch: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [hotspotsHidden, setHotspotsHidden] = useState(false);
  const [initialPoster] = useState(() => sidesById[displayedSideId].media.poster);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const zoomed = zoom !== null && zoom.side === displayedSideId;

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

  /* ── zoom state is shared with the chrome (side buttons reset it, the hint hides) ── */
  const { setZoomed, resetZoomRef } = internals;
  useEffect(() => {
    setZoomed(zoomed);
  }, [zoomed, setZoomed]);
  useEffect(() => {
    resetZoomRef.current = () => setZoom(null);
    return () => {
      resetZoomRef.current = null;
    };
  }, [resetZoomRef]);
  // Phones show the full 1920 render once zoomed in far enough.
  const zoomS = zoom?.s ?? 0;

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

  /* ── frame placement ── */
  const browseOpen = isDesktop && (view === "lista" || filtersOpen);
  const panelOpen = !!selectedId;
  const insets = internals.insets;

  /** The resting layout of any side (no zoom, no selection), for blending during a turn. */
  const baseLayout = useCallback(
    (id: SideId): FrameLayout | null => {
      if (!size) return null;
      const { cw, ch } = size;
      const side = sidesById[id];
      if (isDesktop) {
        const safe: Rect = { x0: 24 + (browseOpen ? BROWSE_W + EDGE : 0), y0: 16, x1: cw - 24, y1: ch - 84 };
        return coverFrame(cw, ch, side.media.width, side.media.height, side.focus, safe);
      }
      return fitFrame(side.media.width, side.media.height, phoneFocus[id], phoneSafe(cw, ch, insets));
    },
    [size, isDesktop, browseOpen, insets],
  );
  const baseLayoutRef = useRef(baseLayout);
  useEffect(() => {
    baseLayoutRef.current = baseLayout;
  }, [baseLayout]);

  const layout = useMemo<FrameLayout | null>(() => {
    if (!size) return null;
    const { cw, ch } = size;
    let l = baseLayout(displayedSideId);
    if (!l) return null;
    const unit = selectedId ? unitsById.get(selectedId) : undefined;
    const poly = unit?.hotspots[displayedSideId];
    if (isDesktop) {
      if (panelOpen && poly) {
        const region: Rect = { x0: 24 + (browseOpen ? BROWSE_W + EDGE : 0), y0: 16, x1: cw - (PANEL_W + 2 * EDGE), y1: ch - 76 };
        l = keepVisible(l, polygonBox(poly), region);
      }
      return l;
    }
    if (zoom && zoom.side === displayedSideId) {
      const safe = phoneSafe(cw, ch, insets);
      const focus = phoneFocus[displayedSideId];
      const z = clampZoom(zoom, l.w, l.h, focus, safe);
      l = { ...l, s: zoom.s, x: z.x, y: z.y };
      if (poly) l = keepVisible(l, polygonBox(poly), safe, 16);
    }
    return l;
  }, [size, baseLayout, displayedSideId, isDesktop, browseOpen, panelOpen, selectedId, zoom, insets]);

  const layoutRef = useRef<FrameLayout | null>(null);
  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  /** Where the floor markers may sit (stage px): right of the facade, clear of the chrome. */
  const markerArea = useMemo<MarkerArea | null>(() => {
    if (!size) return null;
    const { cw, ch } = size;
    if (isDesktop) return { x1: cw - 16, y0: 8, y1: ch - 76 };
    const { top, bottom, right } = phoneInsets(insets);
    return { x1: cw - Math.max(4, right + 4), y0: Math.max(0, top), y1: ch - bottom };
  }, [size, isDesktop, insets]);
  const markersVisible = ready && !selectedId && (isDesktop || view === "zgrada");

  const gestureRef = useRef<Gesture | null>(null);
  const placedOnce = useRef(false);
  const lastSize = useRef<string>("");
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el || !layout || !size) return;
    const sizeKey = `${size.cw}x${size.ch}`;
    const resized = sizeKey !== lastSize.current;
    lastSize.current = sizeKey;
    // A turn in progress drives the frame itself; it ends on this side's layout.
    if (engine.current.running || engine.current.scrubbing || gestureRef.current?.kind === "pinch" || gestureRef.current?.kind === "pan") return;
    const vars = { x: layout.x, y: layout.y, scale: layout.s, transformOrigin: "0 0" };
    if (!placedOnce.current || resized || reducedRef.current) {
      gsap.set(el, vars);
      placedOnce.current = true;
    } else {
      gsap.to(el, { ...vars, duration: 0.5, ease: "power3.out", overwrite: "auto" });
    }
  }, [layout, size]);

  /** Current transform of the frame (mid-tween values included). */
  const liveTransform = useCallback(() => {
    const el = frameRef.current;
    const l = layoutRef.current;
    if (!el) return { x: l?.x ?? 0, y: l?.y ?? 0, s: l?.s ?? 1 };
    return { x: Number(gsap.getProperty(el, "x")), y: Number(gsap.getProperty(el, "y")), s: Number(gsap.getProperty(el, "scaleX")) };
  }, []);

  const setTransform = useCallback((x: number, y: number, s: number) => {
    const el = frameRef.current;
    if (el) gsap.set(el, { x, y, scale: s, transformOrigin: "0 0" });
  }, []);

  /** Blend from a transform to a side's resting layout (t = 0…1). */
  const blendTo = useCallback(
    (from: { x: number; y: number; s: number }, to: FrameLayout | null, t: number) => {
      if (!to) return;
      setTransform(lerp(from.x, to.x, t), lerp(from.y, to.y, t), lerp(from.s, to.s, t));
    },
    [setTransform],
  );

  /* ── drawing ── */
  const draw = useCallback((index: number) => {
    const canvas = canvasRef.current;
    if (!orbit || !canvas) return;
    const i = clamp(Math.round(index), 0, orbit.frames.length - 1);
    if (i === engine.current.lastDrawn) return;
    // nearest decoded frame (search outward a few frames)
    let img: HTMLImageElement | null = null;
    for (let d = 0; d < 8 && !img; d++) {
      img = getReady(frameUrl(clamp(i - d, 0, orbit.frames.length - 1))) ?? getReady(frameUrl(clamp(i + d, 0, orbit.frames.length - 1)));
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
    const url = sidesById[id].media.poster;
    if (base.dataset.poster !== url) {
      base.dataset.poster = url;
      base.sizes = stillSizes(false);
      base.srcset = stillSrcSet(url);
      base.src = url;
      await base.decode().catch(() => undefined);
    }
    if (amb && amb.getAttribute("src") !== url) amb.src = url;
  }, []);

  /* ── transitions (the frame's zoom and position blend along with the turn) ── */
  const playFrames = useCallback(
    async (to: SideId) => {
      if (!orbit) return;
      const canvas = canvasRef.current!;
      const from = engine.current.frame;
      const target = orbit.sideFrame[to];
      const fromT = liveTransform();
      const toL = baseLayoutRef.current(to);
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
          blendTo(fromT, toL, n ? Math.abs(state.f - from) / n : 1);
        },
      });
      engine.current.frame = target;
      await swapBase(to);
      gsap.set(canvas, { opacity: 0 });
    },
    [draw, internals, swapBase, liveTransform, blendTo],
  );

  const crossfade = useCallback(
    async (from: SideId, to: SideId, dir: 1 | -1, quick: boolean) => {
      const base = baseRef.current!;
      const fade = fadeRef.current!;
      const url = posterUrl(to);
      await load(url).catch(() => undefined);
      fade.src = url;
      await fade.decode().catch(() => undefined);
      const duration = quick ? 0.15 : 0.7;
      const parallax = !quick;
      const fromT = liveTransform();
      const toL = baseLayoutRef.current(to);
      gsap.set(fade, { opacity: 0, xPercent: parallax ? dir * 4 : 0, scale: parallax ? 1.03 : 1 });
      const b1 = bearingOfSide(from);
      const b2raw = bearingOfSide(to);
      const b2 = dir === 1 ? b1 - ((b1 - b2raw + 360) % 360) : b1 + ((b2raw - b1 + 360) % 360);
      const st = { b: b1, t: 0 };
      const tl = gsap.timeline();
      tl.to(fade, { opacity: 1, xPercent: 0, scale: 1, duration, ease: "power2.inOut" }, 0);
      if (parallax) tl.to(base, { xPercent: -dir * 4, duration, ease: "power2.inOut" }, 0);
      tl.to(
        st,
        {
          b: b2,
          t: 1,
          duration,
          ease: "power2.inOut",
          onUpdate: () => {
            internals.setBearing(st.b);
            blendTo(fromT, toL, st.t);
          },
        },
        0,
      );
      await tl.then();
      await swapBase(to);
      gsap.set(base, { xPercent: 0 });
      gsap.set(fade, { opacity: 0 });
      internals.setBearing(((b2 % 360) + 360) % 360);
      if (orbit) engine.current.frame = orbit.sideFrame[to];
    },
    [internals, swapBase, liveTransform, blendTo],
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
    setZoom(null);
    if (frameRef.current) gsap.killTweensOf(frameRef.current);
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
    Promise.all(SIDE_IDS.map((id) => load(posterUrl(id)).catch(() => undefined))).then(() => {
      if (!prefersSaveData()) prefetch(framesAround(engine.current.displayed));
    });
  }, [isDesktop]);

  /* ── phones: the full 1920 still once zoomed in past 1.6× of the fit ── */
  useEffect(() => {
    const base = baseRef.current;
    const fitS = baseLayoutRef.current(displayedSideId)?.s ?? 0;
    if (!base || isDesktop) return;
    base.sizes = stillSizes(zoomS > 0 && fitS > 0 && zoomS / fitS > 1.6);
  }, [zoomS, displayedSideId, isDesktop]);

  /* ── input: keyboard ── */
  const { stepSide, goToSide } = v;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const el = e.target as HTMLElement | null;
      if (el && (el.closest("input, select, textarea, [contenteditable='true'], [role='slider'], [role='switch'], [role='radio']") || el.isContentEditable)) return;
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

  /* ── input: pointers ──────────────────────────────────────────────────
   * One gesture, one meaning (DESIGN.md › Mobile viewer):
   *   1 finger sideways, not zoomed → turn the building (orbit scrub, zoom blends)
   *   2 fingers                     → pinch zoom (phones)
   *   1 finger while zoomed         → pan
   *   tap / double tap              → nearest unit / zoom in or out (touch)
   * The mouse keeps exact polygon clicks (hotspot onClick) and drag-to-turn.
   */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const lastPointerType = useRef<string>("mouse");
  const suppressClick = useRef(false);
  const pendingTap = useRef<{ x: number; y: number; t: number; timer: number } | null>(null);
  const liveZoom = useRef<{ x: number; y: number; s: number } | null>(null);

  const neighborOf = (side: SideId, dir: 1 | -1): { id: SideId; wraps: boolean } => {
    const i = SIDE_IDS.indexOf(side);
    const j = (i + dir + SIDE_IDS.length) % SIDE_IDS.length;
    return { id: SIDE_IDS[j], wraps: (dir === 1 && j < i) || (dir === -1 && j > i) };
  };

  const local = (e: { clientX: number; clientY: number }) => {
    const r = containerRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const zoomLimits = () => {
    const fit = baseLayoutRef.current(engine.current.displayed);
    return { fit, min: fit?.s ?? 1, max: (fit?.s ?? 1) * 3 };
  };

  /** Clamp and apply a zoom transform live (no React state per frame). */
  const applyZoom = (z: { x: number; y: number; s: number }) => {
    const { fit, min, max } = zoomLimits();
    const ch = size;
    if (!fit || !ch) return;
    const s = clamp(z.s, min * 0.85, max * 1.1); // a little rubber past the limits
    const safe = phoneSafe(ch.cw, ch.ch, insets);
    const c = clampZoom({ x: z.x, y: z.y, s }, fit.w, fit.h, phoneFocus[engine.current.displayed], safe);
    liveZoom.current = { x: c.x, y: c.y, s };
    setTransform(c.x, c.y, s);
  };

  /** End of a pinch / pan: keep the zoom (React state) or settle back on the whole facade. */
  const commitZoom = () => {
    const z = liveZoom.current;
    liveZoom.current = null;
    const { min, max } = zoomLimits();
    if (!z || z.s <= min * 1.05) {
      setZoom(null);
      // Same layout as before may not re-run the effect: animate back explicitly.
      const fit = baseLayoutRef.current(engine.current.displayed);
      const el = frameRef.current;
      if (fit && el) gsap.to(el, { x: fit.x, y: fit.y, scale: fit.s, duration: reducedRef.current ? 0 : 0.35, ease: "power3.out", overwrite: true });
      return;
    }
    setZoom({ side: engine.current.displayed, s: Math.min(z.s, max), x: z.x, y: z.y });
  };

  const zoomAt = (px: number, py: number, k: number) => {
    const fit = baseLayoutRef.current(engine.current.displayed);
    if (!fit || !size) return;
    const s = fit.s * k;
    const safe = phoneSafe(size.cw, size.ch, insets);
    const c = clampZoom({ x: px - (px - fit.x) * k, y: py - (py - fit.y) * k, s }, fit.w, fit.h, phoneFocus[engine.current.displayed], safe);
    const el = frameRef.current;
    if (el) gsap.to(el, { x: c.x, y: c.y, scale: s, duration: reducedRef.current ? 0 : 0.35, ease: "power3.out", overwrite: true });
    setZoom({ side: engine.current.displayed, s, x: c.x, y: c.y });
  };

  const tapAt = (x: number, y: number) => {
    const l = layoutRef.current;
    if (!l || engine.current.running) return;
    const id = unitAt(x, y, engine.current.displayed, l, floorSheet);
    if (id) v.selectUnit(id);
    else v.hoverUnit(null);
  };

  /** Touch taps wait a moment for a possible second tap (double tap = zoom). */
  const onTouchTap = (x: number, y: number) => {
    if (isDesktop) return tapAt(x, y); // touch on the desktop layout: no zoom, no wait
    const p = pendingTap.current;
    if (p && performance.now() - p.t < 280 && Math.hypot(x - p.x, y - p.y) < 30) {
      window.clearTimeout(p.timer);
      pendingTap.current = null;
      if (zoomed || liveZoom.current) setZoom(null);
      else zoomAt(x, y, 2.5);
      return;
    }
    if (p) window.clearTimeout(p.timer);
    const timer = window.setTimeout(() => {
      pendingTap.current = null;
      tapAt(x, y);
    }, 260);
    pendingTap.current = { x, y, t: performance.now(), timer };
  };
  useEffect(() => {
    const pending = pendingTap;
    return () => window.clearTimeout(pending.current?.timer);
  }, []);

  const startRotate = (id: number, x0: number, lastX: number): Gesture => {
    engine.current.scrubbing = true;
    setHotspotsHidden(true);
    v.hoverUnit(null);
    const from = layoutRef.current ?? baseLayoutRef.current(engine.current.displayed)!;
    return { kind: "rotate", id, x0, lastX, lastT: performance.now(), vx: 0, mode: "rubber", dir: 1, progress: 0, neighbor: null, from };
  };

  const scrub = (g: Extract<Gesture, { kind: "rotate" }>, dx: number) => {
    if (!size) return;
    const dir: 1 | -1 = dx < 0 ? 1 : -1; // dragging left walks the camera to the next side
    const n = neighborOf(engine.current.displayed, dir);
    const canScrub = !!orbit && !n.wraps && !reducedRef.current;
    g.dir = dir;
    g.neighbor = n.id;
    g.mode = canScrub ? "scrub" : "rubber";
    g.progress = clamp(Math.abs(dx) / (size.cw * 0.55), 0, 1);
    if (g.mode === "scrub" && orbit) {
      const fa = orbit.sideFrame[engine.current.displayed];
      const fb = orbit.sideFrame[n.id];
      const f = fa + (fb - fa) * g.progress;
      gsap.set(canvasRef.current, { opacity: 1 });
      draw(f);
      engine.current.frame = f;
      internals.setBearing(bearingAtFrame(f));
      blendTo(g.from, baseLayoutRef.current(n.id), g.progress);
    } else {
      gsap.set(canvasRef.current, { opacity: 0 });
      setTransform(g.from.x + clamp(dx * 0.2, -48, 48), g.from.y, g.from.s);
    }
  };

  const endRotate = async (g: Extract<Gesture, { kind: "rotate" }>, cancelled: boolean) => {
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 0);
    const fling = Math.abs(g.vx) > 0.45 && Math.sign(-g.vx) === g.dir;
    const commit = !cancelled && g.neighbor !== null && (g.progress > 0.3 || fling);
    if (commit && g.neighbor) {
      engine.current.scrubbing = false;
      tick(reducedRef.current);
      if (g.mode === "scrub") goToSide(g.neighbor); // run() continues from the scrubbed frame
      else stepSide(g.dir);
      return;
    }
    // Snap back: frames and framing return together.
    const now = liveTransform();
    const back = { f: engine.current.frame, t: 0 };
    const home = orbit ? orbit.sideFrame[engine.current.displayed] : 0;
    await tween(back, {
      f: home,
      t: 1,
      duration: reducedRef.current ? 0 : 0.35,
      ease: "power2.out",
      onUpdate: () => {
        if (g.mode === "scrub") {
          draw(back.f);
          internals.setBearing(bearingAtFrame(back.f));
        }
        blendTo(now, g.from, back.t);
      },
    });
    engine.current.frame = home;
    gsap.set(canvasRef.current, { opacity: 0 });
    engine.current.scrubbing = false;
    setHotspotsHidden(false);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    lastPointerType.current = e.pointerType;
    if (engine.current.running) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gestureRef.current;
    if (pointers.current.size === 1) {
      gestureRef.current = { kind: "pending", id: e.pointerId, x0: p.x, y0: p.y, t0: performance.now(), type: e.pointerType };
      return;
    }
    if (pointers.current.size === 2 && !isDesktop) {
      // A second finger turns any gesture into a pinch (a half-done turn snaps back).
      if (g?.kind === "rotate") void endRotate(g, true);
      const [a, b] = [...pointers.current.values()];
      containerRef.current?.setPointerCapture(e.pointerId);
      gestureRef.current = {
        kind: "pinch",
        d0: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1),
        mx0: (a.x + b.x) / 2,
        my0: (a.y + b.y) / 2,
        start: liveZoom.current ?? liveTransform(),
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gestureRef.current;
    if (!g) return;
    if (g.kind === "pending" && g.id === e.pointerId) {
      const dx = p.x - g.x0;
      const dy = p.y - g.y0;
      if (Math.hypot(dx, dy) < 8) return;
      if ((zoomed || liveZoom.current) && g.type !== "mouse") {
        containerRef.current?.setPointerCapture(e.pointerId);
        gestureRef.current = { kind: "pan", id: e.pointerId, x0: g.x0, y0: g.y0, start: liveZoom.current ?? liveTransform() };
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) {
        containerRef.current?.setPointerCapture(e.pointerId);
        const r = startRotate(e.pointerId, g.x0, p.x);
        gestureRef.current = r;
        if (r.kind === "rotate") scrub(r, dx);
      } else {
        gestureRef.current = { kind: "none", id: e.pointerId };
      }
      return;
    }
    if (g.kind === "rotate" && g.id === e.pointerId) {
      const now = performance.now();
      g.vx = (p.x - g.lastX) / Math.max(now - g.lastT, 1);
      g.lastX = p.x;
      g.lastT = now;
      scrub(g, p.x - g.x0);
      return;
    }
    if (g.kind === "pan" && g.id === e.pointerId) {
      applyZoom({ x: g.start.x + (p.x - g.x0), y: g.start.y + (p.y - g.y0), s: g.start.s });
      return;
    }
    if (g.kind === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const k = d / g.d0;
      const s = g.start.s * k;
      // Keep the media point that was under the fingers' midpoint under it.
      applyZoom({ x: mx - (g.mx0 - g.start.x) * (s / g.start.s), y: my - (g.my0 - g.start.y) * (s / g.start.s), s });
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.delete(e.pointerId);
    const g = gestureRef.current;
    if (!g) return;
    if (g.kind === "pinch") {
      if (pointers.current.size === 1) {
        // One finger stays down: carry on as a pan from here.
        const [[id, q]] = [...pointers.current.entries()];
        gestureRef.current = { kind: "pan", id, x0: q.x, y0: q.y, start: liveZoom.current ?? liveTransform() };
      } else if (pointers.current.size === 0) {
        gestureRef.current = null;
        commitZoom();
      }
      return;
    }
    if ("id" in g && g.id !== e.pointerId) return;
    gestureRef.current = null;
    if (g.kind === "pending" && !cancelled) {
      const quick = performance.now() - g.t0 < 500 && Math.hypot(p.x - g.x0, p.y - g.y0) < 10;
      if (quick && g.type !== "mouse") onTouchTap(p.x, p.y);
    } else if (g.kind === "rotate") {
      void endRotate(g, cancelled);
    } else if (g.kind === "pan") {
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 0);
      commitZoom();
    }
  };

  const onClickCapture = (e: React.MouseEvent) => {
    // Touch taps are resolved by onTouchTap (generous hit test + double tap), and a drag
    // never clicks: keep the synthesized click away from the hotspots.
    if (suppressClick.current || lastPointerType.current !== "mouse") {
      e.stopPropagation();
      e.preventDefault();
      suppressClick.current = false;
    }
  };

  const onBackgroundClick = (e: React.MouseEvent) => {
    // A click on empty stage (not a unit) clears the hover state only.
    if (e.target === e.currentTarget) v.hoverUnit(null);
  };

  const phone = !isDesktop;
  const canvasW = orbit ? (phone ? 1080 : orbit.width) : 0;
  const canvasH = orbit ? Math.round((canvasW * orbit.height) / orbit.width) : 0;

  return (
    <>
      <div
        ref={containerRef}
        data-testid="stage"
        data-side={displayedSideId}
        data-zoomed={zoomed}
        className={`absolute inset-0 overflow-hidden bg-aura-paper select-none ${
          phone ? "[touch-action:none]" : "[touch-action:pan-y_pinch-zoom]"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
        onClickCapture={onClickCapture}
        onClick={onBackgroundClick}
        aria-roledescription={t.sides.group}
      >
        {/* Desktop only: the same still, blurred, fills whatever the frame does not cover.
            Phones skip it (full-screen blur is the costliest paint on mid-range Android). */}
        {isDesktop && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={ambientRef}
            src={initialPoster}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-[0.55] saturate-[0.85]"
          />
        )}

        <div
          ref={frameRef}
          data-testid="stage-frame"
          className={`absolute left-0 top-0 will-change-transform transition-opacity duration-300 ease-out ${ready ? "opacity-100" : "opacity-0"}`}
          style={{ width: media.width, height: media.height }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={baseRef}
            src={initialPoster}
            srcSet={stillSrcSet(initialPoster)}
            sizes={stillSizes(false)}
            data-poster={initialPoster}
            alt={`${building.name}, ${sidesById[displayedSideId].label[v.locale]}`}
            width={media.width}
            height={media.height}
            draggable={false}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={fadeRef}
            src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 h-full w-full opacity-0"
          />
          {orbit && (
            <canvas
              ref={canvasRef}
              width={canvasW}
              height={canvasH}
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

        <HotspotTooltip layout={layout} hidden={hotspotsHidden || v.isTransitioning} containerWidth={size?.cw ?? 0} />
      </div>

      {/* Outside the gesture surface: a tap on a marker never starts a turn or a unit tap. */}
      <FloorMarkers
        frameRef={frameRef}
        side={displayedSideId}
        mediaWidth={media.width}
        mediaHeight={media.height}
        area={markerArea}
        visible={markersVisible}
        hidden={hotspotsHidden || v.isTransitioning}
      />

      {phone && zoomed && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--aura-inset-top,120px)-3.5rem+0.75rem)] z-30 flex justify-center pr-[var(--aura-inset-right,0px)]">
          <button
            type="button"
            onClick={() => setZoom(null)}
            className="pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full border border-aura-line-strong bg-aura-surface px-5 text-aura-body font-semibold text-aura-ink shadow-[0_8px_24px_rgb(0_0_0/0.35)] transition-transform duration-150 active:scale-[0.97]"
          >
            {t.mobile.zoom.reset}
          </button>
        </div>
      )}
    </>
  );
}
