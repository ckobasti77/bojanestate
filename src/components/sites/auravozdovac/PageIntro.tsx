"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { MOTION, MOTION_OK, TEXT_REVEAL } from "@/lib/aura/motion";
import { gsap, useGSAP } from "@/lib/aura/gsap";

/**
 * The one deliberate entrance per page (DESIGN.md › Site › Motion). Wrap the hero with it and
 * mark its parts: `data-intro` (non-text parts such as the action buttons: opacity + rise,
 * in DOM order, MOTION.stagger apart) and `data-intro-media` (the hero photo / video: opacity +
 * scale 1.06 → 1). Text (headings, paragraphs) is NOT animated here: the site-wide word reveal
 * owns it, so a `data-intro` that lands on copy is released untouched. Runs once on mount;
 * reduced motion and no-JS show the hero as rendered.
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
        const all = gsap.utils.toArray<HTMLElement>("[data-intro]");
        const isCopy = (el: HTMLElement) =>
          el.matches(TEXT_REVEAL.candidateSelector) && !el.querySelector("img, video, svg, canvas");
        // Copy belongs to the text reveal: just undo the CSS pre-hide (opacity).
        const copy = all.filter(isCopy);
        if (copy.length) gsap.set(copy, { opacity: 1 });
        const parts = all.filter((el) => !isCopy(el));
        if (media.length) {
          tl.fromTo(
            media,
            { opacity: 0, scale: 1.06 },
            { opacity: 1, scale: 1, duration: MOTION.entranceMedia, clearProps: "transform" },
            0,
          );
        }
        if (parts.length) {
          tl.fromTo(
            parts,
            { opacity: 0, y: MOTION.y },
            { opacity: 1, y: 0, duration: MOTION.entrance, stagger: MOTION.stagger, clearProps: "transform" },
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
