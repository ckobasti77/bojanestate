"use client";

import type { CSSProperties } from "react";
import { auraFontVariables } from "@/lib/aura/fonts";
import type { Locale } from "@/lib/aura/nav";
import { EnquireModal } from "../EnquireModal";
import { ViewerHeader } from "../ViewerHeader";
import { BrowsePanel } from "./BrowsePanel";
import { Compass } from "./Compass";
import { FloorRail } from "./FloorRail";
import { FloorSheet } from "./FloorSheet";
import { MobileHint } from "./MobileHint";
import { Legend } from "./Legend";
import { Stage } from "./Stage";
import { StageControls } from "./StageControls";
import { UnitPanel } from "./UnitPanel";
import { useViewer } from "./ViewerContext";
import { ViewerProvider, useViewerInternals } from "./ViewerProvider";
import { PANEL_W, EDGE, HEADER_H } from "./layout";

/**
 * Mobile chrome insets as CSS variables on the viewer root (px from each viewport edge), so
 * chrome can sit between other chrome at any font size:
 *   --aura-inset-top      bottom edge of the top chrome (header + legend)
 *   --aura-inset-bottom   top edge of the bottom chrome or an open sheet, from the bottom
 *   --aura-controls-h     the bottom controls alone
 *   --aura-inset-right    floor buttons / docked sheet, from the right
 */
function insetVars(insets: Record<string, { edge: "top" | "bottom" | "right"; px: number }>): CSSProperties {
  let top = HEADER_H;
  let bottom = 0;
  let right = 0;
  for (const [key, { edge, px }] of Object.entries(insets)) {
    // The first-visit hint makes room only for the building, not for the other chrome.
    if (key === "hint") continue;
    if (edge === "top") top = Math.max(top, px);
    else if (edge === "bottom") bottom = Math.max(bottom, px);
    else right = Math.max(right, px);
  }
  return {
    "--aura-inset-top": `${top}px`,
    "--aura-inset-bottom": `${bottom}px`,
    "--aura-controls-h": `${insets.controls?.px ?? 0}px`,
    "--aura-inset-right": `${right}px`,
  } as CSSProperties;
}

function ViewerShell({ locale }: { locale: Locale }) {
  const { t, isDesktop, selectedId, view, filtersOpen } = useViewer();
  const { enquiry, closeEnquiry, insets } = useViewerInternals();
  const compassShift = isDesktop && selectedId ? -(PANEL_W + EDGE) : 0;

  return (
    <div
      data-reveal="off"
      className={`aura-viewer ${auraFontVariables} relative h-dvh overflow-hidden`}
      style={isDesktop ? undefined : insetVars(insets)}
    >
      <h1 className="sr-only">{t.title}</h1>
      <ViewerHeader locale={locale} />
      <main className="absolute inset-x-0 bottom-0 top-14">
        <Stage />
      </main>
      <StageControls />
      {view === "zgrada" && !(isDesktop && filtersOpen) ? <Legend /> : null}
      {/* The compass is desktop-only: on phones the named side buttons replace it. */}
      {isDesktop && (
        <div
          className="absolute bottom-6 right-8 z-20 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `translateX(${compassShift}px)` }}
        >
          <Compass />
        </div>
      )}
      <FloorRail />
      <MobileHint />
      <BrowsePanel />
      <FloorSheet />
      <UnitPanel />
      <EnquireModal
        open={enquiry.open}
        onClose={closeEnquiry}
        locale={locale}
        unitId={enquiry.unitId}
      />
    </div>
  );
}

/** /stanovi and /en/apartments — native apartment viewer (docs/design/DESIGN.md). */
export function StanoviViewer({ locale }: { locale: Locale }) {
  return (
    <ViewerProvider locale={locale}>
      <ViewerShell locale={locale} />
    </ViewerProvider>
  );
}
