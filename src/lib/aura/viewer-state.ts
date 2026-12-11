/**
 * Viewer state that lives in the URL, shared by /stanovi and /en/apartments:
 *   ?strana=jug&stan=A1-500&prikaz=lista&sobe=2,3&sprat=1-5&m2=40-80&slobodni=1&nivo=3
 * (`nivo` = the floor sheet opened from the mobile floor buttons; `sprat` is the filter range.)
 * Same keys in both locales so a shared link survives a language switch.
 */
import {
  AREA_RANGE,
  SIDE_IDS,
  FLOOR_RANGE,
  ROOM_COUNTS,
  isSideId,
  unitsById,
  type SideId,
  type Unit,
} from "./units";

export type ViewMode = "zgrada" | "lista";

export type Filters = {
  /** Selected room counts; empty = all. */
  rooms: number[];
  /** Inclusive floor range. */
  floor: [number, number];
  /** Inclusive total-area range, m². */
  area: [number, number];
  onlyAvailable: boolean;
};

export type UrlState = {
  side: SideId | null;
  unitId: string | null;
  /** Floor whose sheet is open (mobile floor buttons), or null. */
  floorSheet: number | null;
  view: ViewMode;
  filters: Filters;
};

export const DEFAULT_FILTERS: Filters = {
  rooms: [],
  floor: [FLOOR_RANGE.min, FLOOR_RANGE.max],
  area: [AREA_RANGE.min, AREA_RANGE.max],
  onlyAvailable: false,
};

export const PARAM = {
  side: "strana",
  unit: "stan",
  view: "prikaz",
  rooms: "sobe",
  floor: "sprat",
  area: "m2",
  available: "slobodni",
  floorSheet: "nivo",
} as const;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function parseRange(v: string | null, lo: number, hi: number): [number, number] {
  if (!v) return [lo, hi];
  const [a, b] = v.split("-").map((x) => Number(x));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return [lo, hi];
  const x = clamp(Math.min(a, b), lo, hi);
  const y = clamp(Math.max(a, b), lo, hi);
  return [x, y];
}

export function parseUrlState(params: URLSearchParams): UrlState {
  const side = params.get(PARAM.side);
  const unit = params.get(PARAM.unit);
  const rooms = (params.get(PARAM.rooms) ?? "")
    .split(",")
    .map(Number)
    .filter((n) => (ROOM_COUNTS as readonly number[]).includes(n));
  const nivo = params.get(PARAM.floorSheet);
  const floorSheet = nivo !== null && nivo !== "" ? Number(nivo) : NaN;
  return {
    side: isSideId(side) ? side : null,
    unitId: unit && unitsById.has(unit) ? unit : null,
    floorSheet:
      Number.isInteger(floorSheet) && floorSheet >= FLOOR_RANGE.min && floorSheet <= FLOOR_RANGE.max ? floorSheet : null,
    view: params.get(PARAM.view) === "lista" ? "lista" : "zgrada",
    filters: {
      rooms: [...new Set(rooms)].sort(),
      floor: parseRange(params.get(PARAM.floor), FLOOR_RANGE.min, FLOOR_RANGE.max),
      area: parseRange(params.get(PARAM.area), AREA_RANGE.min, AREA_RANGE.max),
      onlyAvailable: params.get(PARAM.available) === "1",
    },
  };
}

/** Writes only non-default values; keeps unrelated params untouched. */
export function writeUrlState(base: URLSearchParams, s: UrlState): URLSearchParams {
  const p = new URLSearchParams(base);
  const set = (k: string, v: string | null) => (v === null ? p.delete(k) : p.set(k, v));
  const f = s.filters;
  const d = DEFAULT_FILTERS;
  set(PARAM.side, s.side && s.side !== SIDE_IDS[0] ? s.side : null);
  set(PARAM.unit, s.unitId);
  set(PARAM.floorSheet, s.floorSheet === null ? null : String(s.floorSheet));
  set(PARAM.view, s.view === "lista" ? "lista" : null);
  set(PARAM.rooms, f.rooms.length ? f.rooms.join(",") : null);
  set(PARAM.floor, f.floor[0] !== d.floor[0] || f.floor[1] !== d.floor[1] ? `${f.floor[0]}-${f.floor[1]}` : null);
  set(PARAM.area, f.area[0] !== d.area[0] || f.area[1] !== d.area[1] ? `${f.area[0]}-${f.area[1]}` : null);
  set(PARAM.available, f.onlyAvailable ? "1" : null);
  return p;
}

export function matchesFilters(u: Unit, f: Filters): boolean {
  if (f.rooms.length && !f.rooms.includes(u.rooms)) return false;
  if (u.floor < f.floor[0] || u.floor > f.floor[1]) return false;
  const areaFiltered = f.area[0] !== DEFAULT_FILTERS.area[0] || f.area[1] !== DEFAULT_FILTERS.area[1];
  // Units without an area in the source only drop out once the area filter is narrowed.
  if (u.areaTotal > 0 ? u.areaTotal < f.area[0] || u.areaTotal > f.area[1] : areaFiltered) return false;
  if (f.onlyAvailable && u.status !== "available") return false;
  return true;
}

export function activeFilterCount(f: Filters): number {
  const d = DEFAULT_FILTERS;
  let n = 0;
  if (f.rooms.length) n++;
  if (f.floor[0] !== d.floor[0] || f.floor[1] !== d.floor[1]) n++;
  if (f.area[0] !== d.area[0] || f.area[1] !== d.area[1]) n++;
  if (f.onlyAvailable) n++;
  return n;
}
