"use client";

import { createContext, useContext } from "react";
import type { Locale } from "@/lib/aura/nav";
import type { SideId, Unit } from "@/lib/aura/units";
import type { Filters, ViewMode } from "@/lib/aura/viewer-state";
import type { ViewerStrings } from "@/lib/aura/viewer-dictionary";

export type HoverSource = "stage" | "list" | "legend";

/**
 * Mobile chrome that covers the stage reports where it ends, so the building fits in the
 * free area at any font size. px is measured from that edge of the viewport: "top" = the
 * element's bottom y, "bottom" = innerHeight − its top y, "right" = innerWidth − its left x.
 */
export type InsetEdge = "top" | "bottom" | "right";

/**
 * Everything a viewer component needs. Provided by <ViewerProvider>; read with useViewer().
 * URL-backed: sideId, selectedId, view, filters (see src/lib/aura/viewer-state.ts).
 */
export type ViewerContextValue = {
  locale: Locale;
  /** dictionary[locale].viewer */
  t: ViewerStrings;
  units: Unit[];

  /* ── sides ── */
  /** Side the viewer is on, or heading to while a transition runs. */
  sideId: SideId;
  /** Side whose hotspots are drawn right now (lags sideId during a transition). */
  displayedSideId: SideId;
  isTransitioning: boolean;
  goToSide: (id: SideId) => void;
  stepSide: (dir: 1 | -1) => void;
  /**
   * Live camera bearing in degrees (0 = north, clockwise), updated every animation frame
   * during an orbit. Subscribe instead of reading through React state to avoid re-renders.
   */
  subscribeBearing: (cb: (deg: number) => void) => () => void;
  getBearing: () => number;

  /* ── selection and hover ── */
  selectedId: string | null;
  /** Select (or clear) a unit. If the unit is drawn on another side, the viewer turns there first. */
  selectUnit: (id: string | null) => void;
  hoveredId: string | null;
  hoverSource: HoverSource | null;
  hoverUnit: (id: string | null, source?: HoverSource) => void;

  /* ── filters ── */
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  matches: (u: Unit) => boolean;
  /** Units passing the filters. */
  matchCount: number;
  activeFilterCount: number;

  /* ── mobile: floor sheet, zoom, chrome insets ── */
  /** Floor whose sheet is open (mobile floor buttons, URL `nivo`), or null. */
  floorSheet: number | null;
  /** Open a floor's sheet (history entry: back closes it), or close it with null. */
  openFloor: (floor: number | null) => void;
  /** The stage is zoomed in (pinch / double-tap); one finger pans instead of turning. */
  zoomed: boolean;
  /** Animate back to the whole facade. */
  resetZoom: () => void;
  /** See InsetEdge. Pass null when the element is gone or closed. */
  reportInset: (key: string, edge: InsetEdge, px: number | null) => void;

  /* ── layout ── */
  view: ViewMode;
  setView: (v: ViewMode) => void;
  filtersOpen: boolean;
  setFiltersOpen: (open: boolean) => void;
  /** min-width: 64rem */
  isDesktop: boolean;
  reducedMotion: boolean;

  /* ── enquiry ── */
  openEnquiry: (unitId?: string) => void;
};

export const ViewerContext = createContext<ViewerContextValue | null>(null);

export function useViewer(): ViewerContextValue {
  const v = useContext(ViewerContext);
  if (!v) throw new Error("useViewer must be used inside <ViewerProvider>");
  return v;
}
