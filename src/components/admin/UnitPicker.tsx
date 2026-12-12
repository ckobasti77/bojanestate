"use client";

import { X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { building, formatArea, unitsById } from "@/lib/aura/units";
import { adminBtn, adminInput, Chip } from "./ui";

const ALL_UNIT_IDS = building.units.map((u) => u.id);

/** Plain text for the datalist and chip titles: "2 sobe | 58 m², A1-500, 3. sprat" ("—" when the area is unknown). */
export function unitSummary(id: string): string {
  const u = unitsById.get(id);
  if (!u) return id;
  const floor = u.floor === 0 ? "prizemlje" : `${u.floor}. sprat`;
  const rooms = u.rooms === 1 ? "1 soba" : `${u.rooms} sobe`;
  return `${rooms} | ${formatArea(u.areaTotal, "sr")}, ${id}, ${floor}`;
}

/**
 * Pick apartments of interest by id (from src/lib/aura/units.ts). Type to
 * filter, Enter or pick from the list to add; chips remove.
 */
export function UnitPicker({
  value,
  onChange,
  disabled,
  id,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  id?: string;
}) {
  const listId = useId();
  const [draft, setDraft] = useState("");

  function add(raw: string) {
    const idUp = raw.trim().toUpperCase();
    if (!unitsById.has(idUp) || value.includes(idUp)) {
      setDraft("");
      return;
    }
    onChange([...value, idUp]);
    setDraft("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  const unknown = draft.trim() !== "" && !unitsById.has(draft.trim().toUpperCase());

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 ? (
        <ul data-reveal="off" className="flex flex-wrap gap-1.5" aria-label="Izabrani stanovi">
          {value.map((u) => (
            <li key={u}>
              <Chip title={unitSummary(u)}>
                <span className="num">{u}</span>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x !== u))}
                  disabled={disabled}
                  className={`${adminBtn.icon} -mr-1.5 size-5 rounded-full`}
                  aria-label={`Ukloni ${u}`}
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </Chip>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        id={id}
        list={listId}
        value={draft}
        onChange={(e) => {
          const next = e.target.value;
          // Picking from the datalist fills the exact id: add it right away.
          if (unitsById.has(next.trim().toUpperCase()) && next.length >= draft.length + 2) add(next);
          else setDraft(next);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => draft && add(draft)}
        disabled={disabled}
        placeholder="npr. A1-500"
        aria-invalid={unknown || undefined}
        autoComplete="off"
        className={`${adminInput} num`}
      />
      <datalist id={listId}>
        {ALL_UNIT_IDS.filter((u) => !value.includes(u)).map((u) => (
          <option key={u} value={u}>
            {unitSummary(u)}
          </option>
        ))}
      </datalist>
    </div>
  );
}
