"use client";

import { useEffect, type RefObject } from "react";
import type { InsetEdge } from "./ViewerContext";
import { useViewer } from "./ViewerContext";

/**
 * Mobile chrome over the stage (legend, floor buttons, bottom controls) reports where it
 * ends, measured from the viewport edge, so Stage fits the building into the free area at any
 * font size (130–150% included). Re-measures on resize of the element and the window.
 * Pass `active = false` (or unmount) to withdraw the inset.
 */
export function useReportInset(
  ref: RefObject<HTMLElement | null>,
  key: string,
  edge: InsetEdge,
  active = true,
) {
  const { reportInset } = useViewer();
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) {
      reportInset(key, edge, null);
      return;
    }
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return reportInset(key, edge, null);
      const px = edge === "top" ? r.bottom : edge === "bottom" ? window.innerHeight - r.top : window.innerWidth - r.left;
      reportInset(key, edge, Math.max(0, px));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      reportInset(key, edge, null);
    };
  }, [ref, key, edge, active, reportInset]);
}
