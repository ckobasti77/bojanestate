import type { Ref } from "react";
import type { Locale } from "@/lib/aura/nav";
import { formatArea, formatPrice, isSoldLike, type Unit } from "@/lib/aura/units";
import { roomsText, viewerStrings } from "@/lib/aura/viewer-dictionary";
import { cn } from "@/lib/utils";
import { RoomSwatch, StatusSwatch } from "./swatches";

export type UnitSummaryVariant = "row" | "compact" | "header" | "sheet" | "tooltip" | "admin";

/**
 * Every place that summarises one unit (floor sheet, list, unit panel / sheet header, hotspot
 * tooltip, admin lists) reads the same way: the facts that decide a visit come first.
 *
 *   top line, ink        rooms | area                  price + VAT
 *   bottom line, muted   unit code                     status swatch + word
 *
 * Both bottom lines stay `text-aura-ink-muted` (7:1 on paper, ≥ 4.5:1 on surface / surface-2 /
 * raised): never ink-faint. Sold-like units keep their price and only drop a font weight.
 */
const SIZES: Record<UnitSummaryVariant, { top: string; bottom: string; swatch: number; gap: string }> = {
  row: { top: "text-aura-md", bottom: "text-aura-md", swatch: 14, gap: "gap-2.5" },
  compact: { top: "text-aura-md", bottom: "text-aura-sm", swatch: 14, gap: "gap-2.5" },
  header: { top: "text-aura-xl", bottom: "text-aura-md", swatch: 18, gap: "gap-3" },
  sheet: { top: "text-aura-lead", bottom: "text-aura-md", swatch: 16, gap: "gap-2.5" },
  tooltip: { top: "text-aura-sm", bottom: "text-aura-xs", swatch: 12, gap: "gap-2" },
  admin: { top: "text-aura-sm", bottom: "text-aura-xs", swatch: 12, gap: "gap-2" },
};

/** "4 sobe | 121,26 m²" / "4 rooms | 121.26 m²" (plain text) */
export function unitFactsText(unit: Unit, locale: Locale): string {
  const t = viewerStrings[locale];
  return `${roomsText(t, unit.rooms)} | ${formatArea(unit.areaTotal, locale)}`;
}

/** "409.999 € + PDV" / "€409,999 + VAT"; "Cena na upit" / "Price on request" when there is no price. */
export function unitPriceText(unit: Unit, locale: Locale): string {
  const t = viewerStrings[locale];
  return unit.priceEur ? `${formatPrice(unit.priceEur, locale)} ${t.unit.vat}` : t.unit.priceOnRequest;
}

/** Plain-text twin of the summary (accessible names, titles). */
export function unitSummaryLabel(unit: Unit, locale: Locale): string {
  const t = viewerStrings[locale];
  return [unitFactsText(unit, locale), unit.id, unitPriceText(unit, locale), t.status[unit.status]].join(", ");
}

function Facts({ unit, locale }: { unit: Unit; locale: Locale }) {
  const t = viewerStrings[locale];
  return (
    <>
      {roomsText(t, unit.rooms)}
      <span className="mx-1 font-normal text-aura-ink-muted" aria-hidden="true">
        |
      </span>
      <span className="sr-only"> | </span>
      {formatArea(unit.areaTotal, locale)}
    </>
  );
}

export function UnitSummary({
  unit,
  locale,
  variant = "row",
  swatch = true,
  headingRef,
  heading = false,
  className,
}: {
  unit: Unit;
  locale: Locale;
  variant?: UnitSummaryVariant;
  swatch?: boolean;
  /** Render the top-left line as the (focusable) <h2> of a panel / sheet. */
  heading?: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
}) {
  const t = viewerStrings[locale];
  const s = SIZES[variant];
  const soldLike = isSoldLike(unit.status);
  const topWeight = soldLike ? "font-medium" : "font-semibold";
  const topLeft = cn("num min-w-0 text-aura-ink", s.top, topWeight, "leading-snug");

  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-2 gap-y-1", className)}>
      <div className={cn("flex min-w-0 items-start", s.gap)}>
        {swatch && (
          <span className={cn("flex shrink-0 items-center", variant === "header" ? "h-8" : "h-[1.4em]", s.top)}>
            <RoomSwatch rooms={unit.rooms} size={s.swatch} />
          </span>
        )}
        <div className="min-w-0">
          {heading ? (
            <h2 ref={headingRef} data-sheet-heading tabIndex={-1} className={cn(topLeft, "outline-none")}>
              <Facts unit={unit} locale={locale} />
            </h2>
          ) : (
            <p className={topLeft}>
              <Facts unit={unit} locale={locale} />
            </p>
          )}
          <p className={cn("num leading-snug text-aura-ink-muted", s.bottom)}>{unit.id}</p>
        </div>
      </div>
      <div className="ml-auto min-w-0 text-right">
        <p className={cn("num whitespace-nowrap leading-snug text-aura-ink", s.top, topWeight)}>
          {unitPriceText(unit, locale)}
        </p>
        <p className={cn("flex items-center justify-end gap-1.5 leading-snug text-aura-ink-muted", s.bottom)}>
          <StatusSwatch status={unit.status} size={Math.min(s.swatch, 14)} />
          {t.status[unit.status]}
        </p>
      </div>
    </div>
  );
}
