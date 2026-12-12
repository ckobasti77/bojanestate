"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Hand, MoveHorizontal } from "lucide-react";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { UI_MOTION } from "@/lib/aura/motion";
import { useWordReplay } from "@/hooks/useWordReplay";
import { usePhoneLandscape } from "./MobileSheet";
import { useReportInset } from "./useReportInset";
import { useViewer } from "./ViewerContext";

const STORAGE_KEY = "aura-viewer-hint-v2";
const FADE_MS = 240;

function wasSeen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function remember() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Storage blocked: the hint simply shows again on the next visit.
  }
}

type Phase = "shown" | "leaving" | "gone";

const noSubscribe = () => () => {};

/** A hand sliding left and right: "swipe the building". Static with reduced motion. */
function SwipeHand({ animate }: { animate: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !animate) return;
      gsap.fromTo(el, { x: -12 }, { x: 12, duration: 0.8, ease: "sine.inOut", repeat: -1, yoyo: true });
    },
    { dependencies: [animate], revertOnUpdate: true },
  );
  return (
    <span className="flex shrink-0 items-center gap-2 text-aura-ink" aria-hidden="true">
      <MoveHorizontal className="size-6" />
      <span ref={ref} className="inline-flex">
        <Hand className="size-8" />
      </span>
    </span>
  );
}

/** One-time "turn the building" card; gone for good after any real interaction. */
export function MobileHint() {
  const { t, isDesktop, view, selectedId, floorSheet, zoomed, sideId, reducedMotion } = useViewer();
  const [initialSide] = useState(sideId);
  const [phase, setPhase] = useState<Phase>("shown");
  // The server snapshot says "seen", so nothing renders until the client has checked storage.
  const seen = useSyncExternalStore(noSubscribe, wasSeen, () => true);

  const dismissed = sideId !== initialSide || !!selectedId || floorSheet !== null || zoomed;
  // Latch (state adjusted during render, React's documented pattern); storage is written after the fade.
  if (phase === "shown" && dismissed) setPhase("leaving");

  useEffect(() => {
    if (phase !== "leaving") return;
    const id = window.setTimeout(
      () => {
        remember();
        setPhase("gone");
      },
      reducedMotion ? 0 : FADE_MS,
    );
    return () => window.clearTimeout(id);
  }, [phase, reducedMotion]);

  const visible = !(isDesktop || view !== "zgrada" || seen || phase === "gone");
  return <HintCard visible={visible} leaving={phase === "leaving"} reducedMotion={reducedMotion} onOk={() => setPhase("leaving")} t={t} />;
}

/**
 * Sits just above the bottom controls (near the thumb), left of the floor buttons, and reports
 * its height as an inset ("hint", which only the stage reads): the building fits above it
 * instead of under it, and settles back once the hint is gone.
 */
function HintCard({
  visible,
  leaving,
  reducedMotion,
  onOk,
  t,
}: {
  visible: boolean;
  leaving: boolean;
  reducedMotion: boolean;
  onOk: () => void;
  t: ReturnType<typeof useViewer>["t"];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const landscape = usePhoneLandscape();
  useReportInset(ref, "hint", landscape ? "top" : "bottom", visible && !leaving);

  // Entrance 240ms (opacity + 8px lift); on leaving it fades out over the same time. Reduced motion: none.
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reducedMotion) return;
      if (leaving) gsap.to(el, { opacity: 0, ...UI_MOTION.short, overwrite: true });
      else gsap.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, ...UI_MOTION.short, overwrite: true, clearProps: "transform" });
    },
    { dependencies: [visible, leaving, landscape, reducedMotion] },
  );
  // The sentences arrive word by word once when the card shows (again if it re-lays out sideways).
  useWordReplay(ref, { active: visible, deps: [landscape], preset: "chrome" });

  if (!visible) return null;
  if (landscape) {
    // Sideways there is little height: one line, no second sentence.
    return (
      <div
        ref={ref}
        className="pointer-events-none absolute left-3 right-[calc(var(--aura-inset-right,0px)+12px)] top-[calc(var(--aura-inset-top,96px)+6px)] z-30"
      >
        <div
          role="status"
          className="pointer-events-auto flex items-center gap-3 rounded-aura-panel border border-aura-line-strong bg-aura-surface py-1 pl-3 pr-1 shadow-[0_8px_24px_rgb(0_0_0/0.35)]"
        >
          <SwipeHand animate={!reducedMotion} />
          <p className="min-w-0 flex-1 text-aura-body font-semibold text-aura-ink">{t.mobile.hint.swipe}</p>
          <button
            type="button"
            onClick={onOk}
            className="min-h-12 shrink-0 rounded-aura-control px-4 text-aura-body font-semibold text-aura-ink underline decoration-aura-accent underline-offset-4 active:scale-[0.97]"
          >
            {t.mobile.hint.ok}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div
      ref={ref}
      className="pointer-events-none absolute left-3 right-[calc(var(--aura-inset-right,0px)+12px)] bottom-[calc(var(--aura-controls-h,140px)+8px)] z-30"
    >
      <div
        role="status"
        className="@container pointer-events-auto rounded-aura-panel border border-aura-line-strong bg-aura-surface px-4 py-3 shadow-[0_8px_24px_rgb(0_0_0/0.35)]"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <SwipeHand animate={!reducedMotion} />
          <p className="min-w-0 flex-1 basis-[10rem] text-aura-lead font-semibold leading-snug text-aura-ink">
            {t.mobile.hint.swipe}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {/* Narrow card (big text, two-column floor panel): the swipe sentence is the one that matters. */}
          <p className="min-w-0 flex-1 basis-40 text-aura-md text-aura-ink-muted @max-[17rem]:hidden">{t.mobile.hint.floors}</p>
          <button
            type="button"
            onClick={onOk}
            className="min-h-12 shrink-0 rounded-aura-control border border-aura-line-strong bg-aura-paper px-5 text-aura-body font-semibold text-aura-ink transition-transform duration-150 active:scale-[0.97]"
          >
            {t.mobile.hint.ok}
          </button>
        </div>
      </div>
    </div>
  );
}
