"use client";

import { useEffect } from "react";
import { createTextReveal } from "@/lib/aura/text-reveal";

/**
 * Mounts the site-wide text reveal once, in RootShell. Renders nothing.
 * The controller lives in `src/lib/aura/text-reveal.ts`; the CSS that hides copy before first
 * paint and the arming script come from `src/lib/aura/motion.ts`. A change of the OS
 * reduced-motion setting restarts it (and reduced motion shows everything in place).
 */
export function TextRevealGlobal() {
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let controller = createTextReveal({ reducedMotion: query.matches });
    controller.start();

    const onChange = () => {
      controller.stop();
      controller = createTextReveal({ reducedMotion: query.matches });
      controller.start();
    };
    query.addEventListener("change", onChange);

    return () => {
      query.removeEventListener("change", onChange);
      controller.stop();
    };
  }, []);

  return null;
}
