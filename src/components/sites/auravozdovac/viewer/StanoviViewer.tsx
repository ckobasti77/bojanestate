"use client";

import { auraFontVariables } from "@/lib/aura/fonts";
import type { Locale } from "@/lib/aura/nav";
import { EnquireModal } from "../EnquireModal";
import { ViewerHeader } from "../ViewerHeader";
import { BrowsePanel } from "./BrowsePanel";
import { Compass } from "./Compass";
import { Legend } from "./Legend";
import { Stage } from "./Stage";
import { StageControls } from "./StageControls";
import { UnitPanel } from "./UnitPanel";
import { useViewer } from "./ViewerContext";
import { ViewerProvider, useViewerInternals } from "./ViewerProvider";
import { PANEL_W, EDGE } from "./layout";

function ViewerShell({ locale }: { locale: Locale }) {
  const { t, isDesktop, selectedId, view, filtersOpen } = useViewer();
  const { enquiry, closeEnquiry } = useViewerInternals();
  const compassShift = isDesktop && selectedId ? -(PANEL_W + EDGE) : 0;

  return (
    <div className={`aura-viewer ${auraFontVariables} relative h-dvh overflow-hidden`}>
      <h1 className="sr-only">{t.title}</h1>
      <ViewerHeader locale={locale} />
      <main className="absolute inset-x-0 bottom-0 top-14">
        <Stage />
      </main>
      <StageControls />
      {view === "zgrada" && !(isDesktop && filtersOpen) ? <Legend /> : null}
      <div
        className={`absolute z-20 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isDesktop ? "bottom-6 right-8" : "right-4 top-[76px]"
        } ${!isDesktop && view === "lista" ? "hidden" : ""}`}
        style={{ transform: `translateX(${compassShift}px)` }}
      >
        <Compass />
      </div>
      <BrowsePanel />
      <UnitPanel />
      <EnquireModal
        open={enquiry.open}
        onClose={closeEnquiry}
        locale={locale}
        unitId={enquiry.unitId}
        tone="viewer"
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
