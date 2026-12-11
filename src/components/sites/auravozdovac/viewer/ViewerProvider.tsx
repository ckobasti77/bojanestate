"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";
import { dictionary } from "@/lib/aura/dictionary";
import type { Locale } from "@/lib/aura/nav";
import { SIDE_IDS, building, sidesById, unitSide, unitsById, type SideId } from "@/lib/aura/units";
import {
  DEFAULT_FILTERS,
  activeFilterCount as countActive,
  matchesFilters,
  parseUrlState,
  writeUrlState,
  type Filters,
  type UrlState,
  type ViewMode,
} from "@/lib/aura/viewer-state";
import { DESKTOP_MQ, REDUCED_MOTION_MQ } from "./layout";
import { ViewerContext, type HoverSource, type InsetEdge, type ViewerContextValue } from "./ViewerContext";

/* ── media queries ── */
function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/* ── internals the stage drives (not part of the public contract) ── */
export type ViewerInternals = {
  setDisplayedSide: (id: SideId) => void;
  setTransitioning: (v: boolean) => void;
  setBearing: (deg: number) => void;
  /** Set by stepSide when the step wraps around an open orbit (wrap = crossfade, not frames). */
  wrapIntentRef: React.RefObject<boolean>;
  /** Latest target side, readable synchronously inside the transition loop. */
  targetSideRef: React.RefObject<SideId>;
  enquiry: { open: boolean; unitId?: string };
  closeEnquiry: () => void;
  /** Stage reports its zoom state and registers how to reset it. */
  setZoomed: (v: boolean) => void;
  resetZoomRef: React.RefObject<(() => void) | null>;
  /** Chrome insets reported through reportInset, keyed by reporter. */
  insets: Record<string, { edge: InsetEdge; px: number }>;
};

const InternalsContext = createContext<ViewerInternals | null>(null);

export function useViewerInternals(): ViewerInternals {
  const v = useContext(InternalsContext);
  if (!v) throw new Error("useViewerInternals must be used inside <ViewerProvider>");
  return v;
}

export function bearingOfSide(id: SideId): number {
  return sidesById[id].compassDeg;
}

export function ViewerProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const params = useSearchParams();
  // Only the first render reads the URL; afterwards local state is the source of truth
  // and is mirrored back into the URL (replaceState / pushState), plus popstate below.
  const [initial] = useState<UrlState>(() => parseUrlState(new URLSearchParams(params.toString())));
  const [initialSide] = useState<SideId>(() => {
    if (initial.side) return initial.side;
    const u = initial.unitId ? unitsById.get(initial.unitId) : undefined;
    return (u && unitSide(u)) || SIDE_IDS[0];
  });

  const [sideId, setSideId] = useState<SideId>(initialSide);
  const [displayedSideId, setDisplayedSide] = useState<SideId>(initialSide);
  const [isTransitioning, setTransitioning] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initial.unitId);
  const [floorSheet, setFloorSheet] = useState<number | null>(initial.floorSheet);
  const [zoomed, setZoomed] = useState(false);
  const resetZoomRef = useRef<(() => void) | null>(null);
  const [insets, setInsets] = useState<Record<string, { edge: InsetEdge; px: number }>>({});
  const [hovered, setHovered] = useState<{ id: string | null; source: HoverSource | null }>({
    id: null,
    source: null,
  });
  const [filters, setFiltersState] = useState<Filters>(initial.filters);
  const [view, setViewState] = useState<ViewMode>(initial.view);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [enquiry, setEnquiry] = useState<{ open: boolean; unitId?: string }>({ open: false });

  const isDesktop = useMedia(DESKTOP_MQ);
  const reducedMotion = useMedia(REDUCED_MOTION_MQ);

  const targetSideRef = useRef<SideId>(initialSide);
  const wrapIntentRef = useRef(false);
  const pushedUnitRef = useRef(false);
  const pushedFloorRef = useRef(false);

  /* ── bearing store (per-frame, outside React) ── */
  const bearingRef = useRef(bearingOfSide(initialSide));
  const listenersRef = useRef(new Set<(deg: number) => void>());
  const setBearing = useCallback((deg: number) => {
    bearingRef.current = deg;
    listenersRef.current.forEach((cb) => cb(deg));
  }, []);
  const subscribeBearing = useCallback((cb: (deg: number) => void) => {
    listenersRef.current.add(cb);
    return () => {
      listenersRef.current.delete(cb);
    };
  }, []);
  const getBearing = useCallback(() => bearingRef.current, []);

  /* ── URL sync ── */
  const stateRef = useRef<UrlState>(initial);
  useLayoutEffect(() => {
    stateRef.current = { side: sideId, unitId: selectedId, floorSheet, view, filters };
  }, [sideId, selectedId, floorSheet, view, filters]);

  const writeUrl = useCallback((mode: "replace" | "push", override?: Partial<UrlState>) => {
    const next = { ...stateRef.current, ...override };
    const qs = writeUrlState(new URLSearchParams(window.location.search), next).toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    if (url === `${window.location.pathname}${window.location.search}${window.location.hash}`) return;
    if (mode === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }, []);

  // Filters and view are written debounced (sliders fire many changes per second).
  useEffect(() => {
    const id = window.setTimeout(() => writeUrl("replace"), 250);
    return () => window.clearTimeout(id);
  }, [filters, view, writeUrl]);

  // Back / forward: adopt whatever the URL says now.
  useEffect(() => {
    const onPop = () => {
      const s = parseUrlState(new URLSearchParams(window.location.search));
      // An entry we pushed is gone once its param is gone (back); forward re-adds it as
      // a plain entry, which then closes with replaceState.
      pushedUnitRef.current = false;
      if (s.floorSheet === null) pushedFloorRef.current = false;
      setSelectedId(s.unitId);
      setFloorSheet(s.floorSheet);
      setFiltersState(s.filters);
      setViewState(s.view);
      const u = s.unitId ? unitsById.get(s.unitId) : undefined;
      const side = s.side ?? (u && unitSide(u)) ?? targetSideRef.current;
      targetSideRef.current = side;
      setSideId(side);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* ── actions ── */
  const goToSide = useCallback(
    (id: SideId) => {
      if (id === targetSideRef.current) return;
      wrapIntentRef.current = false;
      targetSideRef.current = id;
      setSideId(id);
      writeUrl("replace", { side: id });
    },
    [writeUrl],
  );

  const stepSide = useCallback(
    (dir: 1 | -1) => {
      const i = SIDE_IDS.indexOf(targetSideRef.current);
      const j = (i + dir + SIDE_IDS.length) % SIDE_IDS.length;
      const wraps = (dir === 1 && j < i) || (dir === -1 && j > i);
      const id = SIDE_IDS[j];
      targetSideRef.current = id;
      wrapIntentRef.current = wraps && !(building.orbit?.loop ?? false);
      setSideId(id);
      writeUrl("replace", { side: id });
    },
    [writeUrl],
  );

  const selectUnit = useCallback(
    (id: string | null) => {
      if (id === null) {
        if (stateRef.current.unitId === null) return;
        setSelectedId(null);
        if (pushedUnitRef.current) {
          pushedUnitRef.current = false;
          window.history.back();
        } else {
          writeUrl("replace", { unitId: null });
        }
        return;
      }
      const u = unitsById.get(id);
      if (!u) return;
      // Corner units are drawn on two sides: stay on the current one when it shows the unit.
      const side = u.hotspots[targetSideRef.current]?.length ? targetSideRef.current : unitSide(u);
      const patch: Partial<UrlState> = { unitId: id };
      if (side && side !== targetSideRef.current) {
        wrapIntentRef.current = false;
        targetSideRef.current = side;
        setSideId(side);
        patch.side = side;
      }
      const wasOpen = stateRef.current.unitId !== null;
      setSelectedId(id);
      if (wasOpen) {
        writeUrl("replace", patch);
      } else {
        pushedUnitRef.current = true;
        writeUrl("push", patch);
      }
    },
    [writeUrl],
  );

  /** Floor sheet: one history entry, so the back gesture closes it (and a unit opened from it). */
  const openFloor = useCallback(
    (floor: number | null) => {
      const cur = stateRef.current;
      if (floor === null) {
        if (cur.floorSheet === null) return;
        setFloorSheet(null);
        if (pushedFloorRef.current && cur.unitId === null) {
          pushedFloorRef.current = false;
          window.history.back();
        } else {
          writeUrl("replace", { floorSheet: null });
        }
        return;
      }
      if (cur.floorSheet === floor && cur.unitId === null) return;
      setFloorSheet(floor);
      if (cur.unitId !== null) {
        // Replace the unit's entry with the floor's: back still leaves the floor first.
        setSelectedId(null);
        pushedFloorRef.current = pushedUnitRef.current || pushedFloorRef.current;
        pushedUnitRef.current = false;
        writeUrl("replace", { floorSheet: floor, unitId: null });
      } else if (cur.floorSheet !== null) {
        writeUrl("replace", { floorSheet: floor });
      } else {
        pushedFloorRef.current = true;
        writeUrl("push", { floorSheet: floor });
      }
    },
    [writeUrl],
  );

  const resetZoom = useCallback(() => resetZoomRef.current?.(), []);

  const reportInset = useCallback((key: string, edge: InsetEdge, px: number | null) => {
    setInsets((cur) => {
      const prev = cur[key];
      if (px === null) {
        if (!prev) return cur;
        const next = { ...cur };
        delete next[key];
        return next;
      }
      const v = Math.round(px);
      if (prev && prev.edge === edge && prev.px === v) return cur;
      return { ...cur, [key]: { edge, px: v } };
    });
  }, []);

  const hoverUnit = useCallback((id: string | null, source: HoverSource = "stage") => {
    setHovered((h) => (h.id === id && h.source === (id ? source : null) ? h : { id, source: id ? source : null }));
  }, []);

  const setFilters = useCallback((patch: Partial<Filters>) => {
    setFiltersState((f) => ({ ...f, ...patch }));
  }, []);
  const resetFilters = useCallback(() => setFiltersState(DEFAULT_FILTERS), []);

  const setView = useCallback((v: ViewMode) => setViewState(v), []);
  const openEnquiry = useCallback((unitId?: string) => setEnquiry({ open: true, unitId }), []);
  const closeEnquiry = useCallback(() => setEnquiry((e) => ({ ...e, open: false })), []);

  const matches = useCallback((u: (typeof building.units)[number]) => matchesFilters(u, filters), [filters]);
  const matchCount = useMemo(() => building.units.filter((u) => matchesFilters(u, filters)).length, [filters]);

  const value = useMemo<ViewerContextValue>(
    () => ({
      locale,
      t: dictionary[locale].viewer,
      units: building.units,
      sideId,
      displayedSideId,
      isTransitioning,
      goToSide,
      stepSide,
      subscribeBearing,
      getBearing,
      selectedId,
      selectUnit,
      hoveredId: hovered.id,
      hoverSource: hovered.source,
      hoverUnit,
      filters,
      setFilters,
      resetFilters,
      matches,
      matchCount,
      activeFilterCount: countActive(filters),
      floorSheet,
      openFloor,
      zoomed,
      resetZoom,
      reportInset,
      view,
      setView,
      filtersOpen,
      setFiltersOpen,
      isDesktop,
      reducedMotion,
      openEnquiry,
    }),
    [
      locale,
      sideId,
      displayedSideId,
      isTransitioning,
      goToSide,
      stepSide,
      subscribeBearing,
      getBearing,
      selectedId,
      selectUnit,
      hovered,
      hoverUnit,
      filters,
      setFilters,
      resetFilters,
      matches,
      matchCount,
      floorSheet,
      openFloor,
      zoomed,
      resetZoom,
      reportInset,
      view,
      setView,
      filtersOpen,
      isDesktop,
      reducedMotion,
      openEnquiry,
    ],
  );

  const internals = useMemo<ViewerInternals>(
    () => ({
      setDisplayedSide,
      setTransitioning,
      setBearing,
      wrapIntentRef,
      targetSideRef,
      enquiry,
      closeEnquiry,
      setZoomed,
      resetZoomRef,
      insets,
    }),
    [setBearing, enquiry, closeEnquiry, insets],
  );

  return (
    <ViewerContext.Provider value={value}>
      <InternalsContext.Provider value={internals}>{children}</InternalsContext.Provider>
    </ViewerContext.Provider>
  );
}
