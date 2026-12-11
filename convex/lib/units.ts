import { lumiereUnits } from "../../src/lib/aura/units.data";

/** Every unit id the website viewer knows (src/lib/aura/units.ts), e.g. "A1-500". */
export const UNIT_IDS: ReadonlySet<string> = new Set(lumiereUnits.map((u) => u.id));

export function isKnownUnitId(id: string): boolean {
  return UNIT_IDS.has(id);
}
