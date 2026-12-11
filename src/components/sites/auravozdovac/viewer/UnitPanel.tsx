"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { FileText, X, ZoomIn } from "lucide-react";
import { formatArea, formatPrice, isSoldLike, unitsById, type Unit } from "@/lib/aura/units";
import { floorText, roomsText } from "@/lib/aura/viewer-dictionary";
import { useViewer } from "./ViewerContext";
import { RoomSwatch, StatusSwatch } from "./swatches";
import { SHEET_FULL_VH, SHEET_PEEK_VH } from "./layout";

type Snap = "peek" | "full";

const DRAG_TAP_PX = 6;
const FLICK_PX_PER_MS = 0.6;

const primaryButton =
  "inline-flex h-11 w-full items-center justify-center rounded-aura-control bg-aura-accent px-4 font-aura-ui text-aura-md font-semibold text-aura-on-accent transition-[background-color,transform] duration-150 hover:bg-aura-accent-hi active:scale-[0.98] disabled:opacity-50";

export function UnitPanel() {
  const { t, locale, selectedId, selectUnit, openEnquiry, isDesktop, reducedMotion } = useViewer();

  const selected = selectedId ? (unitsById.get(selectedId) ?? null) : null;
  const open = selected !== null;
  // Keep rendering the last unit while the panel animates out.
  const [shown, setShown] = useState<Unit | null>(null);
  if (selected && selected !== shown) setShown(selected);
  const unit = selected ?? shown;

  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const wasOpenRef = useRef(false);
  const lastIdRef = useRef<string | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const snapRef = useRef<Snap>("peek");
  const [snap, setSnap] = useState<Snap>("peek");
  const drag = useRef<{ startY: number; startTy: number; lastY: number; lastT: number; vy: number; moved: boolean } | null>(null);

  /* ── sheet geometry (mobile) ── */
  const positions = useCallback(() => {
    const el = rootRef.current;
    const vh = window.innerHeight;
    const height = el ? el.offsetHeight : (SHEET_FULL_VH / 100) * vh;
    return {
      full: 0,
      peek: ((SHEET_FULL_VH - SHEET_PEEK_VH) / 100) * vh,
      hidden: height + 8,
    };
  }, []);

  const setSnapBoth = useCallback((s: Snap) => {
    snapRef.current = s;
    setSnap(s);
  }, []);

  const moveSheet = useCallback(
    (to: Snap | "hidden") => {
      const el = rootRef.current;
      if (!el) return;
      const y = positions()[to];
      gsap.to(el, {
        y,
        duration: reducedMotion ? 0 : 0.38,
        ease: "power3.out",
        overwrite: true,
      });
    },
    [positions, reducedMotion],
  );

  /* ── open / close motion ── */
  useGSAP(
    () => {
      const el = rootRef.current;
      if (!el) return;
      const wasOpen = wasOpenRef.current;
      wasOpenRef.current = open;
      // If this context is reverted (unmount, or StrictMode's dev double-mount), the tweens
      // below are undone too — forget that we were open so the next mount animates in again.
      const forget = () => {
        wasOpenRef.current = wasOpen;
      };
      if (!open && !wasOpen) return forget;

      if (isDesktop) {
        gsap.set(el, { y: 0, clearProps: "y" });
        if (open && !wasOpen) {
          gsap.set(el, { visibility: "visible" });
          if (reducedMotion) {
            gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" });
          } else {
            gsap.fromTo(
              el,
              { x: 24, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.42, ease: "power3.out", overwrite: true },
            );
          }
        } else if (!open && wasOpen) {
          gsap.to(el, {
            x: reducedMotion ? 0 : 24,
            opacity: 0,
            duration: reducedMotion ? 0.12 : 0.28,
            ease: reducedMotion ? "none" : "power2.in",
            overwrite: true,
            onComplete: () => {
              gsap.set(el, { visibility: "hidden" });
            },
          });
        }
        return forget;
      }

      // Mobile bottom sheet
      gsap.set(el, { x: 0, clearProps: "x" });
      if (open && !wasOpen) {
        setSnapBoth("peek");
        const p = positions();
        gsap.set(el, { visibility: "visible", opacity: 1 });
        gsap.fromTo(
          el,
          { y: reducedMotion ? p.peek : p.hidden },
          { y: p.peek, duration: reducedMotion ? 0 : 0.42, ease: "power3.out", overwrite: true },
        );
      } else if (!open && wasOpen) {
        const p = positions();
        gsap.to(el, {
          y: reducedMotion ? gsap.getProperty(el, "y") : p.hidden,
          opacity: reducedMotion ? 0 : 1,
          duration: reducedMotion ? 0.12 : 0.28,
          ease: reducedMotion ? "none" : "power2.in",
          overwrite: true,
          onComplete: () => {
            gsap.set(el, { visibility: "hidden", opacity: 1 });
          },
        });
      }
      return forget;
    },
    { dependencies: [open, isDesktop, reducedMotion], scope: rootRef },
  );

  /* ── content swap: cross-fade the body, reset scroll ── */
  useEffect(() => {
    const body = bodyRef.current;
    if (!selectedId || !body) return;
    const prev = lastIdRef.current;
    lastIdRef.current = selectedId;
    body.scrollTop = 0;
    if (prev && prev !== selectedId) {
      gsap.fromTo(body, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: "none", overwrite: true });
    }
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) lastIdRef.current = null;
  }, [selectedId]);

  /* ── focus management (non-modal) ── */
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (selectedId) {
      if (!prevOpenRef.current) {
        const active = document.activeElement;
        restoreFocusRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
      }
      prevOpenRef.current = true;
      const el = rootRef.current;
      if (el) gsap.set(el, { visibility: "visible" });
      headingRef.current?.focus({ preventScroll: true });
    } else if (prevOpenRef.current) {
      prevOpenRef.current = false;
      const back = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (back && back.isConnected) back.focus({ preventScroll: true });
    }
  }, [selectedId]);

  /* ── Escape ── */
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (dialogRef.current?.open) return;
      selectUnit(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, selectUnit]);

  /* ── sheet drag ── */
  function onHandleDown(e: ReactPointerEvent<HTMLButtonElement>) {
    const el = rootRef.current;
    if (!el) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gsap.killTweensOf(el);
    drag.current = {
      startY: e.clientY,
      startTy: Number(gsap.getProperty(el, "y")),
      lastY: e.clientY,
      lastT: e.timeStamp,
      vy: 0,
      moved: false,
    };
  }

  function onHandleMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    const el = rootRef.current;
    if (!d || !el) return;
    const dy = e.clientY - d.startY;
    if (Math.abs(dy) > DRAG_TAP_PX) d.moved = true;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.vy = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    if (!d.moved) return;
    const p = positions();
    gsap.set(el, { y: Math.min(Math.max(d.startTy + dy, p.full), p.hidden) });
  }

  function onHandleUp(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    const el = rootRef.current;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d || !el) return;
    if (!d.moved) {
      const next: Snap = snapRef.current === "peek" ? "full" : "peek";
      setSnapBoth(next);
      moveSheet(next);
      return;
    }
    const p = positions();
    const y = Number(gsap.getProperty(el, "y"));
    let target: Snap | "hidden";
    if (d.vy > FLICK_PX_PER_MS) target = snapRef.current === "full" ? "peek" : "hidden";
    else if (d.vy < -FLICK_PX_PER_MS) target = "full";
    else {
      const candidates: [Snap | "hidden", number][] = [
        ["full", p.full],
        ["peek", p.peek],
        ["hidden", p.hidden],
      ];
      // Dragging down past peek closes; otherwise nearest of full / peek.
      target = y > p.peek + (p.hidden - p.peek) * 0.25 ? "hidden" : candidates.slice(0, 2).sort((a, b) => Math.abs(a[1] - y) - Math.abs(b[1] - y))[0][0];
    }
    if (target === "hidden") {
      selectUnit(null);
    } else {
      setSnapBoth(target);
      moveSheet(target);
    }
  }

  /* ── floor-plan dialog ── */
  function onDialogClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) e.currentTarget.close();
  }

  if (!unit) {
    return <div ref={rootRef} className="invisible" aria-hidden="true" />;
  }

  const sold = isSoldLike(unit.status);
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

  const cta = (
    <button type="button" onClick={() => openEnquiry(unit.id)} className={primaryButton}>
      {t.unit.enquire}
    </button>
  );

  const rootClass = isDesktop
    ? "invisible absolute right-4 top-[72px] bottom-4 z-40 flex w-[420px] flex-col overflow-hidden rounded-aura-panel border border-aura-line bg-aura-glass backdrop-blur-[18px]"
    : "invisible absolute inset-x-0 bottom-0 z-40 flex h-[90dvh] flex-col overflow-hidden rounded-t-aura-panel border border-b-0 border-aura-line bg-aura-glass backdrop-blur-[18px]";

  return (
    <div
      ref={rootRef}
      className={`${rootClass} font-aura-ui text-aura-ink`}
      role="region"
      aria-label={`${t.unit.label} ${unit.id}`}
    >
      {!isDesktop && (
        <button
          type="button"
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          aria-expanded={snap === "full"}
          aria-label={snap === "full" ? t.unit.collapse : t.unit.expand}
          className="flex h-11 w-full shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
        >
          <span className="h-1.5 w-10 rounded-full bg-aura-line-strong" aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        onClick={() => selectUnit(null)}
        aria-label={t.unit.close}
        className="absolute right-2 top-2 z-10 flex size-11 items-center justify-center rounded-aura-control text-aura-ink-muted transition-[background-color,color,transform] duration-150 hover:bg-aura-surface-2 hover:text-aura-ink active:scale-95"
      >
        <X className="size-5" aria-hidden="true" />
      </button>

      <div
        ref={bodyRef}
        className={`min-h-0 flex-1 px-5 pb-5 ${isDesktop ? "pt-5" : "pt-0"} ${
          isDesktop || snap === "full" ? "overflow-y-auto overscroll-contain" : "overflow-hidden"
        }`}
      >
        {/* 1. Heading */}
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="num pr-12 font-aura-display text-aura-4xl leading-tight text-aura-ink outline-none"
        >
          {unit.id}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-aura-md text-aura-ink-muted">
          <span className="inline-flex items-center gap-2">
            <RoomSwatch rooms={unit.rooms} />
            <span className="tabular-nums">{roomsText(t, unit.rooms)}</span>
          </span>
          <span className="tabular-nums">{floorText(t, unit.floor)}</span>
          <span className="inline-flex items-center gap-2 text-aura-ink">
            <StatusSwatch status={unit.status} />
            <span>{t.status[unit.status]}</span>
          </span>
        </div>

        {/* 2. Price */}
        <div className="mt-5 rounded-aura-control border border-aura-line bg-aura-surface/60 p-4">
          {sold ? (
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
                  <span className="text-aura-sm text-aura-ink-muted">{t.unit.vat}</span>
                </p>
              ) : (
                <p className="text-aura-lg font-semibold text-aura-ink">{t.unit.priceOnRequest}</p>
              )}
              <p className="mt-2 text-aura-sm text-aura-ink-muted">
                {t.unit.parking}: {t.unit.parkingOnRequest}
              </p>
              {unit.status === "reserved" && (
                <p className="mt-3 text-aura-md text-aura-ink-muted">{t.unit.reservedNote}</p>
              )}
            </>
          )}
        </div>

        {!isDesktop && <div className="mt-4">{cta}</div>}

        {/* 3. Facts */}
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0 border-t border-aura-line pt-2">
              <dt className="text-aura-sm text-aura-ink-muted">{label}</dt>
              <dd className="num text-aura-md text-aura-ink">{value}</dd>
            </div>
          ))}
        </dl>

        {/* 4. Floor plan */}
        <h3 className="mt-6 mb-2 text-aura-md font-semibold text-aura-ink">{t.unit.floorPlan}</h3>
        {unit.floorPlan ? (
          <button
            type="button"
            onClick={() => dialogRef.current?.showModal()}
            aria-label={t.unit.zoomPlan}
            className="group relative block w-full overflow-hidden rounded-aura-control border border-aura-line transition-[border-color,transform] duration-150 hover:border-aura-line-strong active:scale-[0.99]"
          >
            <img
              src={unit.floorPlan}
              alt={`${t.unit.floorPlan} ${unit.id}`}
              width={1200}
              height={1540}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full"
            />
            <span className="absolute bottom-2 right-2 flex size-11 items-center justify-center rounded-aura-control bg-aura-glass text-aura-ink backdrop-blur-[18px]">
              <ZoomIn className="size-5" aria-hidden="true" />
            </span>
          </button>
        ) : (
          <div className="flex aspect-[1200/1540] w-full items-center justify-center rounded-aura-control border border-dashed border-aura-line bg-aura-surface/60 text-aura-md text-aura-ink-faint">
            {t.unit.noPlan}
          </div>
        )}

        {/* 5. Key plan */}
        {unit.keyPlan && (
          <>
            <h3 className="mt-6 mb-2 text-aura-md font-semibold text-aura-ink">{t.unit.keyPlan}</h3>
            <div className="overflow-hidden rounded-aura-control border border-aura-line">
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

        {/* 6. Rooms */}
        {unit.roomsList.length > 0 && (
          <>
            <h3 className="mt-6 mb-2 text-aura-md font-semibold text-aura-ink">{t.unit.roomsList}</h3>
            <ul className="divide-y divide-aura-line border-y border-aura-line">
              {unit.roomsList.map((r, i) => (
                <li key={`${r.name}-${i}`} className="flex items-baseline justify-between gap-4 py-2 text-aura-md">
                  <span className="text-aura-ink">{(t.roomNames as Record<string, string>)[r.name] ?? r.name}</span>
                  <span className="num text-aura-ink-muted">{formatArea(r.m2, locale)}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* 7. PDF */}
        {unit.pdf && (
          <a
            href={unit.pdf}
            target="_blank"
            rel="noopener"
            className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-aura-control border border-aura-line-strong text-aura-md font-semibold text-aura-ink transition-[background-color,transform] duration-150 hover:bg-aura-surface-2 active:scale-[0.98]"
          >
            <FileText className="size-5" aria-hidden="true" />
            {t.unit.pdf}
          </a>
        )}
      </div>

      {/* 8. Pinned footer (desktop; on mobile the CTA sits under the price so it shows at peek) */}
      {isDesktop && <div className="shrink-0 border-t border-aura-line p-4">{cta}</div>}

      <dialog
        ref={dialogRef}
        onClick={onDialogClick}
        aria-label={`${t.unit.floorPlan} ${unit.id}`}
        className="m-auto max-h-[96dvh] max-w-[min(96vw,60rem)] rounded-aura-panel border border-aura-line bg-aura-surface p-3 text-aura-ink backdrop:bg-aura-scrim"
      >
        <div className="mb-2 flex items-center justify-between gap-4">
          <span className="num pl-1 font-aura-display text-aura-xl">{unit.id}</span>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t.unit.closePlan}
            className="flex size-11 items-center justify-center rounded-aura-control text-aura-ink-muted transition-[background-color,color,transform] duration-150 hover:bg-aura-surface-2 hover:text-aura-ink active:scale-95"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {unit.floorPlan && (
          <img
            src={unit.floorPlan}
            alt={`${t.unit.floorPlan} ${unit.id}`}
            width={1200}
            height={1540}
            decoding="async"
            className="mx-auto block h-auto max-h-[calc(90dvh-3.5rem)] w-auto max-w-full rounded-aura-control"
          />
        )}
      </dialog>
    </div>
  );
}
