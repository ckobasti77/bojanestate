"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { MOTION, MOTION_OK } from "@/lib/aura/motion";
import { gsap, useGSAP } from "@/lib/aura/gsap";

/**
 * The one deliberate entrance per page (DESIGN.md › Site › Motion). Wrap the hero with it and
 * mark its parts: `data-intro` (text and actions, in DOM order, 80ms apart) and
 * `data-intro-media` (the hero photo / video: opacity + scale 1.06 → 1, 1.6s).
 * Runs once on mount; reduced motion and no-JS show the hero as rendered.
 */
export function PageIntro({
  children,
  className,
  as: Tag = "section",
  id,
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const tl = gsap.timeline({ defaults: { ease: MOTION.ease } });
        const media = gsap.utils.toArray<HTMLElement>("[data-intro-media]");
        const parts = gsap.utils.toArray<HTMLElement>("[data-intro]");
        if (media.length) {
          tl.fromTo(
            media,
            { autoAlpha: 0, scale: 1.06 },
            { autoAlpha: 1, scale: 1, duration: MOTION.entranceMedia, clearProps: "transform" },
            0,
          );
        }
        if (parts.length) {
          tl.fromTo(
            parts,
            { autoAlpha: 0, y: MOTION.y },
            { autoAlpha: 1, y: 0, duration: MOTION.entrance, stagger: MOTION.stagger, clearProps: "transform" },
            media.length ? 0.25 : 0,
          );
        }
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} id={id} className={className}>
      {children}
    </Tag>
  );
}
