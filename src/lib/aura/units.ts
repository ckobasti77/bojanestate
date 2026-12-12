/**
 * Apartment viewer data layer (/stanovi, /en/apartments).
 *
 * Everything the viewer draws comes from `building` below: sides and their media, the
 * optional orbit frame sequence, optional transition clips, and the units with their
 * per-side hotspot polygons in normalized 0–1 coordinates of that side's media.
 *
 * Swapping in real assets is a data change only:
 *  - new stills per side → `sides[].media.poster` (+ width/height if not 16:9 1920×1080)
 *  - an orbit sequence → `orbit.frames` + `orbit.sideFrame`
 *  - transition clips  → `transitions[]` (video sources, or extracted frames)
 *  - redrawn hotspots   → `units[].hotspots[side]`
 *
 * DEMO ONLY: the current media and units come from the Lumiere viewer
 * (scripts/import-lumiere-units.mjs → units.data.ts).
 */
import {
  LUMIERE_MEDIA,
  lumiereHotspotBounds,
  lumiereOrbitFrames,
  lumiereSideFrame,
  lumiereUnits,
} from "./units.data";
import type { Locale } from "./nav";

export type Localized = { sr: string; en: string };

export type SideId = "jug" | "istok" | "sever";
export type UnitStatus = "available" | "reserved" | "sold" | "unavailable";
export type Orientation = "jug" | "sever" | "istok" | "zapad";

/** [x, y], normalized 0–1 of the side media (x / width, y / height). */
export type Point = [number, number];
/** [x0, y0, x1, y1], normalized 0–1. */
export type Box = [number, number, number, number];

export type MediaSource = { src: string; type: string };

export type SideMedia = {
  /** Intrinsic pixel size of the side's still / video — hotspots are locked to this aspect. */
  width: number;
  height: number;
  /** Still shown when the side is idle (and the first paint). */
  poster: string;
  /** Optional ambient loop for the idle side (muted, plays inline). */
  idleVideo?: MediaSource[];
};

export type Side = {
  id: SideId;
  /** What the viewer looks at, e.g. "Ulica" / "Street". */
  label: Localized;
  /** Compass direction the facade faces, e.g. "Jug" / "South". */
  direction: Localized;
  /** Bearing (degrees, 0 = north, clockwise) of the facade's outward normal — the camera stands there. */
  compassDeg: number;
  media: SideMedia;
  /** Region that must stay visible when the stage crops (narrow screens frame this box). */
  focus: Box;
};

/** A frame sequence that orbits the building; sides are keyframes inside it. */
export type Orbit = {
  width: number;
  height: number;
  frames: readonly string[];
  sideFrame: Record<SideId, number>;
  /** false = open path: wrapping from the last side to the first crossfades instead of playing frames. */
  loop: boolean;
};

/** Optional dedicated clip between two adjacent sides (used when there is no orbit). */
export type Transition = {
  from: SideId;
  to: SideId;
  video?: MediaSource[];
  frames?: readonly string[];
};

export type RoomLine = { name: string; m2: number };

export type Unit = {
  /** e.g. "A1-500" */
  id: string;
  /** e.g. "A1" */
  lamela: string;
  /** 0 = ground floor */
  floor: number;
  rooms: number;
  /** m², net living area */
  areaNet: number;
  /** m², terrace */
  terrace: number;
  /** m², total */
  areaTotal: number;
  status: UnitStatus;
  /** EUR, excl. VAT; null = price on request */
  priceEur: number | null;
  orientation: Orientation | null;
  /** View description, Serbian source text (translated through dictionary.viewer.views). */
  view: string | null;
  /** Room breakdown, Serbian source names (translated through dictionary.viewer.roomNames). */
  roomsList: RoomLine[];
  floorPlan: string | null;
  keyPlan: string | null;
  pdf: string | null;
  hotspots: Partial<Record<SideId, Point[]>>;
};

export type Building = {
  name: string;
  /** True while media are third-party placeholders. */
  demo: boolean;
  sides: Side[];
  orbit: Orbit | null;
  transitions: Transition[];
  units: Unit[];
};

const pad = (b: Box, px: number, py: number): Box => [
  Math.max(0, b[0] - px),
  Math.max(0, b[1] - py),
  Math.min(1, b[2] + px),
  Math.min(1, b[3] + py),
];

const posterAt = (side: SideId) => lumiereOrbitFrames[lumiereSideFrame[side]];

export const building: Building = {
  name: "Aura",
  demo: true,
  sides: [
    {
      id: "jug",
      label: { sr: "Ulica", en: "Street" },
      direction: { sr: "Jug", en: "South" },
      compassDeg: 180,
      media: { width: LUMIERE_MEDIA.width, height: LUMIERE_MEDIA.height, poster: posterAt("jug") },
      focus: pad(lumiereHotspotBounds.jug, 0.04, 0.05),
    },
    {
      id: "istok",
      label: { sr: "Bočna fasada", en: "Side facade" },
      direction: { sr: "Istok", en: "East" },
      compassDeg: 90,
      media: { width: LUMIERE_MEDIA.width, height: LUMIERE_MEDIA.height, poster: posterAt("istok") },
      focus: pad(lumiereHotspotBounds.istok, 0.12, 0.05),
    },
    {
      id: "sever",
      label: { sr: "Dvorište", en: "Courtyard" },
      direction: { sr: "Sever", en: "North" },
      compassDeg: 0,
      media: { width: LUMIERE_MEDIA.width, height: LUMIERE_MEDIA.height, poster: posterAt("sever") },
      focus: pad(lumiereHotspotBounds.sever, 0.04, 0.05),
    },
  ],
  orbit: {
    width: LUMIERE_MEDIA.width,
    height: LUMIERE_MEDIA.height,
    frames: lumiereOrbitFrames,
    sideFrame: lumiereSideFrame,
    loop: false,
  },
  transitions: [],
  units: lumiereUnits,
};

/* ── Lookups and helpers ─────────────────────────────────────────────── */

export const SIDE_IDS: SideId[] = building.sides.map((s) => s.id);

export const sidesById: Record<SideId, Side> = Object.fromEntries(
  building.sides.map((s) => [s.id, s]),
) as Record<SideId, Side>;

export const unitsById: Map<string, Unit> = new Map(building.units.map((u) => [u.id, u]));

export function isSideId(v: string | null | undefined): v is SideId {
  return !!v && (SIDE_IDS as string[]).includes(v);
}

/** The side a unit is drawn on (first side with a polygon). */
export function unitSide(u: Unit): SideId | null {
  for (const id of SIDE_IDS) if (u.hotspots[id]?.length) return id;
  return null;
}

export function unitsOnSide(side: SideId): Unit[] {
  return building.units.filter((u) => u.hotspots[side]?.length);
}

/** Units drawn on a side on one floor, left to right as they appear on the facade. */
export function unitsOnSideFloor(side: SideId, floor: number): Unit[] {
  return building.units
    .filter((u) => u.floor === floor && u.hotspots[side]?.length)
    .sort((a, b) => polygonBox(a.hotspots[side]!)[0] - polygonBox(b.hotspots[side]!)[0]);
}

/** Every floor number of the building, lowest first (0 = ground floor). */
export const FLOORS: number[] = [...new Set(building.units.map((u) => u.floor))].sort((a, b) => a - b);

/**
 * A floor's units grouped by side: the given side first, then the others in orbit order.
 * Corner units drawn on two sides are listed once, under the first side that shows them.
 */
export function floorUnitsBySide(floor: number, first: SideId): { side: SideId; units: Unit[] }[] {
  const order = [first, ...SIDE_IDS.filter((s) => s !== first)];
  const seen = new Set<string>();
  const groups: { side: SideId; units: Unit[] }[] = [];
  for (const side of order) {
    const units = unitsOnSideFloor(side, floor).filter((u) => !seen.has(u.id));
    units.forEach((u) => seen.add(u.id));
    if (units.length) groups.push({ side, units });
  }
  return groups;
}

/** The units left and right of a unit on the same floor, as seen from a side. */
export function floorNeighbors(unitId: string, side: SideId): { left: Unit | null; right: Unit | null } {
  const u = unitsById.get(unitId);
  if (!u || !u.hotspots[side]?.length) return { left: null, right: null };
  const row = unitsOnSideFloor(side, u.floor);
  const i = row.findIndex((x) => x.id === unitId);
  return { left: row[i - 1] ?? null, right: row[i + 1] ?? null };
}

/** One floor's band on a side's keyframe, normalized 0–1 (y down). */
export type FloorBand = { floor: number; top: number; bottom: number; center: number };

/**
 * The floors drawn on a side, top floor first, each as the vertical band covered by its units'
 * hotspot rectangles (the Lumiere mapping draws every unit as an axis-aligned rectangle on the
 * side's keyframe). Floors with no unit on the side get no band. Used by the floor markers.
 */
export function floorBands(side: SideId): FloorBand[] {
  return FLOORS.flatMap((floor) => {
    const boxes = unitsOnSideFloor(side, floor).map((u) => polygonBox(u.hotspots[side]!));
    if (!boxes.length) return [];
    const top = Math.min(...boxes.map((b) => b[1]));
    const bottom = Math.max(...boxes.map((b) => b[3]));
    return [{ floor, top, bottom, center: (top + bottom) / 2 }];
  }).sort((a, b) => a.center - b.center);
}

/** Right edge (normalized x) of a side's units: where the floor markers line up. */
export function unitsRightEdge(side: SideId): number {
  const boxes = unitsOnSide(side).map((u) => polygonBox(u.hotspots[side]!));
  return boxes.length ? Math.max(...boxes.map((b) => b[2])) : 1;
}

/** Bounding box of a polygon. */
export function polygonBox(points: Point[]): Box {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export const ROOM_COUNTS = [1, 2, 3, 4] as const;
export const FLOOR_RANGE = {
  min: Math.min(...building.units.map((u) => u.floor)),
  max: Math.max(...building.units.map((u) => u.floor)),
};
export const AREA_RANGE = {
  min: Math.floor(Math.min(...building.units.map((u) => u.areaTotal).filter((a) => a > 0))),
  max: Math.ceil(Math.max(...building.units.map((u) => u.areaTotal))),
};

/** CSS custom property holding the fill colour for a room count (tokens in globals.css). */
export function roomColorVar(rooms: number): string {
  const n = Math.min(Math.max(rooms, 1), 4);
  return `var(--aura-room-${n})`;
}

export function isSoldLike(status: UnitStatus): boolean {
  return status === "sold" || status === "unavailable";
}

const nf = (locale: Locale, opts: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(locale === "sr" ? "sr-Latn-RS" : "en-GB", opts);

/** "47,5 m²"; "—" when the source has no area (two Lumiere records). */
export function formatArea(m2: number, locale: Locale): string {
  if (!(m2 > 0)) return "—";
  return `${nf(locale, { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(m2)} m²`;
}

export function formatPrice(eur: number, locale: Locale): string {
  return nf(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(eur);
}
