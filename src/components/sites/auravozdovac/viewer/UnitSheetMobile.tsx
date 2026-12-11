"use client";

import { useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, FileText, MessageCircle, Phone, X, ZoomIn } from "lucide-react";
import { PHONE_TEL, whatsappUrl } from "@/lib/aura/contact";
import { floorNeighbors, formatArea, formatPrice, unitsById, type Unit } from "@/lib/aura/units";
import { floorText, roomsText } from "@/lib/aura/viewer-dictionary";
import { MobileSheet } from "./MobileSheet";
import { RoomSwatch, StatusSwatch } from "./swatches";
import { useViewer } from "./ViewerContext";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-aura-control border border-aura-line-strong px-4 text-aura-body font-semibold text-aura-ink transition-[background-color,transform] duration-150 active:scale-[0.97] active:bg-aura-surface-2";

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-aura-control bg-aura-surface-2 px-3.5 py-2.5">
      <p className="text-aura-label text-aura-ink-muted">{label}</p>
      <div className="mt-0.5 flex items-center gap-2 text-aura-lead font-semibold text-aura-ink">
        {children}
      </div>
    </div>
  );
}

/** The unit as a bottom sheet on phones and tablets (DESIGN.md › Mobile viewer). */
export function UnitSheetMobile() {
  const { t, locale, selectedId, selectUnit, openEnquiry, displayedSideId } = useViewer();

  const selected = selectedId ? (unitsById.get(selectedId) ?? null) : null;
  // Keep rendering the last unit while the sheet animates out.
  const [shown, setShown] = useState<Unit | null>(null);
  if (selected && selected !== shown) setShown(selected);
  const unit = selected ?? shown;

  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <MobileSheet
      open={selected !== null}
      onClose={() => selectUnit(null)}
      label={unit ? `${t.unit.label} ${unit.id}` : t.unit.label}
      insetKey="unit"
      peek={0.6}
      contentKey={unit?.id ?? null}
      header={
        unit ? (
          <h2
            data-sheet-heading
            tabIndex={-1}
            className="num font-aura-display text-aura-3xl font-semibold leading-tight text-aura-ink outline-none"
          >
            {unit.id}
          </h2>
        ) : null
      }
    >
      {unit && (
        <UnitBody
          unit={unit}
          neighbors={floorNeighbors(unit.id, displayedSideId)}
          dialogRef={dialogRef}
          onSelect={selectUnit}
          onEnquire={openEnquiry}
          t={t}
          locale={locale}
        />
      )}
    </MobileSheet>
  );
}

type BodyProps = {
  unit: Unit;
  neighbors: { left: Unit | null; right: Unit | null };
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  onSelect: (id: string | null) => void;
  onEnquire: (id?: string) => void;
  t: ReturnType<typeof useViewer>["t"];
  locale: ReturnType<typeof useViewer>["locale"];
};

function UnitBody({ unit, neighbors, dialogRef, onSelect, onEnquire, t, locale }: BodyProps) {
  const soldLike = unit.status === "sold" || unit.status === "unavailable";
  const orientationLabel = unit.orientation ? (t.orientations as Record<string, string>)[unit.orientation] : null;
  const viewLabel = unit.view ? ((t.views as Record<string, string>)[unit.view] ?? unit.view) : null;

  const facts: [string, string][] = [
    [t.unit.areaNet, formatArea(unit.areaNet, locale)],
    [t.unit.terrace, formatArea(unit.terrace, locale)],
    [t.unit.areaTotal, formatArea(unit.areaTotal, locale)],
    [t.unit.rooms, String(unit.rooms)],
    [t.unit.floor, floorText(t, unit.floor)],
    [t.unit.lamela, unit.lamela],
  ];
  if (orientationLabel) facts.push([t.unit.orientation, orientationLabel]);
  if (viewLabel) facts.push([t.unit.view, viewLabel]);

  const whatsappHref = whatsappUrl(t.mobile.unit.whatsappText.replace("{id}", unit.id));

  return (
    <div className="font-aura-ui">
      {/* a. Four fact tiles */}
      <div className="grid grid-cols-2 gap-2">
        <Tile label={t.unit.floor}>
          <span className="num">{floorText(t, unit.floor)}</span>
        </Tile>
        <Tile label={t.unit.rooms}>
          <RoomSwatch rooms={unit.rooms} size={16} />
          <span className="num">{roomsText(t, unit.rooms)}</span>
        </Tile>
        <Tile label={t.mobile.unit.area}>
          <span className="num">{formatArea(unit.areaTotal, locale)}</span>
        </Tile>
        <Tile label={t.list.colStatus}>
          <StatusSwatch status={unit.status} size={16} />
          <span>{t.status[unit.status]}</span>
        </Tile>
      </div>

      {/* b. Price */}
      <div className="mt-4">
        {soldLike ? (
          <p className="text-aura-md text-aura-ink-muted">
            {unit.status === "sold" ? t.unit.soldNote : t.unit.unavailableNote}
          </p>
        ) : (
          <>
            {unit.priceEur !== null ? (
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="num text-aura-2xl font-semibold text-aura-ink">
                  {formatPrice(unit.priceEur, locale)}
                </span>
                <span className="text-aura-label text-aura-ink-muted">{t.unit.vat}</span>
              </p>
            ) : (
              <p className="text-aura-xl font-semibold text-aura-ink">{t.unit.priceOnRequest}</p>
            )}
            <p className="mt-1 text-aura-label text-aura-ink-muted">
              {t.unit.parking}: {t.unit.parkingOnRequest}
            </p>
            {unit.status === "reserved" && (
              <p className="mt-2 text-aura-md text-aura-ink-muted">{t.unit.reservedNote}</p>
            )}
          </>
        )}
      </div>

      {/* c. Actions */}
      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => onEnquire(unit.id)}
          className="inline-flex min-h-14 w-full items-center justify-center rounded-aura-control bg-aura-accent px-4 text-aura-lead font-semibold text-aura-on-accent transition-[background-color,transform] duration-150 hover:bg-aura-accent-hi active:scale-[0.97]"
        >
          {t.unit.enquire}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <a href={PHONE_TEL} className={`${secondaryButton} min-h-12`}>
            <Phone className="size-5 shrink-0" aria-hidden="true" />
            {t.mobile.unit.call}
          </a>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`${secondaryButton} min-h-12`}
          >
            <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
            {t.mobile.unit.whatsapp}
          </a>
        </div>
      </div>

      {/* d. Neighbours */}
      <h3 className="mt-6 mb-2 text-aura-label text-aura-ink-muted">{t.mobile.unit.neighbors}</h3>
      <div className="grid grid-cols-2 gap-2">
        <NeighborButton unit={neighbors.left} dir="prev" label={t.mobile.unit.prev} onSelect={onSelect} />
        <NeighborButton unit={neighbors.right} dir="next" label={t.mobile.unit.next} onSelect={onSelect} />
      </div>

      {/* e. Details */}
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0 border-t border-aura-line pt-2">
            <dt className="text-aura-label text-aura-ink-muted">{label}</dt>
            <dd className="num text-aura-body text-aura-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-6 mb-2 text-aura-lead font-semibold text-aura-ink">{t.unit.floorPlan}</h3>
      {unit.floorPlan ? (
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          aria-label={t.unit.zoomPlan}
          className="relative block w-full overflow-hidden rounded-aura-control border border-aura-line transition-transform duration-150 active:scale-[0.99]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={unit.floorPlan}
            alt={`${t.unit.floorPlan} ${unit.id}`}
            width={1200}
            height={1540}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
          <span className="absolute bottom-2 right-2 flex size-12 items-center justify-center rounded-aura-control bg-aura-surface text-aura-ink">
            <ZoomIn className="size-6" aria-hidden="true" />
          </span>
        </button>
      ) : (
        <div className="flex aspect-[1200/1540] w-full items-center justify-center rounded-aura-control border border-dashed border-aura-line bg-aura-surface-2 text-aura-md text-aura-ink-muted">
          {t.unit.noPlan}
        </div>
      )}

      {unit.keyPlan && (
        <>
          <h3 className="mt-6 mb-2 text-aura-lead font-semibold text-aura-ink">{t.unit.keyPlan}</h3>
          <div className="overflow-hidden rounded-aura-control border border-aura-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={unit.keyPlan}
              alt={`${t.unit.keyPlan} ${unit.id}`}
              width={800}
              height={582}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full"
            />
          </div>
        </>
      )}

      {unit.roomsList.length > 0 && (
        <>
          <h3 className="mt-6 mb-2 text-aura-lead font-semibold text-aura-ink">{t.unit.roomsList}</h3>
          <ul className="divide-y divide-aura-line border-y border-aura-line">
            {unit.roomsList.map((r, i) => (
              <li key={`${r.name}-${i}`} className="flex items-baseline justify-between gap-4 py-3 text-aura-md">
                <span className="text-aura-ink">{(t.roomNames as Record<string, string>)[r.name] ?? r.name}</span>
                <span className="num text-aura-ink-muted">{formatArea(r.m2, locale)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {unit.pdf && (
        <a
          href={unit.pdf}
          target="_blank"
          rel="noopener"
          className={`${secondaryButton} mt-6 min-h-12 w-full`}
        >
          <FileText className="size-5 shrink-0" aria-hidden="true" />
          {t.unit.pdf}
        </a>
      )}

      <dialog
        ref={dialogRef}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        aria-label={`${t.unit.floorPlan} ${unit.id}`}
        className="m-auto max-h-[96dvh] max-w-[min(96vw,60rem)] rounded-aura-panel border border-aura-line bg-aura-surface p-3 text-aura-ink backdrop:bg-aura-scrim"
      >
        <div className="mb-2 flex items-center justify-between gap-4">
          <span className="num pl-1 font-aura-display text-aura-xl">{unit.id}</span>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t.unit.closePlan}
            className="flex size-12 items-center justify-center rounded-aura-control border border-aura-line-strong text-aura-ink transition-transform duration-150 active:scale-[0.97]"
          >
            <X className="size-6" aria-hidden="true" />
          </button>
        </div>
        {unit.floorPlan && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={unit.floorPlan}
            alt={`${t.unit.floorPlan} ${unit.id}`}
            width={1200}
            height={1540}
            decoding="async"
            className="mx-auto block h-auto max-h-[calc(90dvh-4rem)] w-auto max-w-full rounded-aura-control"
          />
        )}
      </dialog>
    </div>
  );
}

function NeighborButton({
  unit,
  dir,
  label,
  onSelect,
}: {
  unit: Unit | null;
  dir: "prev" | "next";
  label: string;
  onSelect: (id: string | null) => void;
}) {
  const Chevron = dir === "prev" ? ChevronLeft : ChevronRight;
  const content = (
    <>
      {dir === "prev" && <Chevron className="size-6 shrink-0" aria-hidden="true" />}
      <span className={`flex min-w-0 flex-col ${dir === "prev" ? "items-start text-left" : "items-end text-right"}`}>
        <span className="text-aura-label text-aura-ink-muted">{label}</span>
        <span className="num text-aura-body font-semibold text-aura-ink">{unit ? unit.id : "–"}</span>
      </span>
      {dir === "next" && <Chevron className="size-6 shrink-0" aria-hidden="true" />}
    </>
  );
  const base = `${secondaryButton} min-h-14 min-w-0 justify-between px-3`;
  if (!unit) {
    return (
      <div aria-disabled="true" className={`${base} opacity-40`}>
        {content}
      </div>
    );
  }
  return (
    <button type="button" onClick={() => onSelect(unit.id)} className={base}>
      {content}
    </button>
  );
}
