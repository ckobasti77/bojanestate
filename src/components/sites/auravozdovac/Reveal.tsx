"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { MOTION, MOTION_OK } from "@/lib/aura/motion";
import { gsap, useGSAP } from "@/lib/aura/gsap";

type RevealProps = {
  children?: ReactNode;
  className?: string;
  /** Element to render. Default div. */
  as?: ElementType;
  /** Delay in milliseconds. */
  delay?: number;
  /** Animate the direct children one after another instead of the wrapper. */
  stagger?: boolean;
  /** Travel in px (default 24). */
  y?: number;
  id?: string;
};

/**
 * Scroll reveal (DESIGN.md › Site › Motion): opacity + 24px rise, 600ms power3.out, once,
 * when the element reaches 85% of the viewport. Server markup is fully visible; the `.js`
 * pre-hide in globals.css only applies when scripts run and motion is allowed, and GSAP
 * always ends on the visible state. Reduced motion: nothing moves, nothing hides.
 */
export function Reveal({ children, className, as: Tag = "div", delay = 0, stagger = false, y = MOTION.y, id }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const targets = stagger ? Array.from(el.children) : [el];
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          targets,
          { autoAlpha: 0, y },
          {
            autoAlpha: 1,
            y: 0,
            duration: MOTION.reveal,
            ease: MOTION.ease,
            delay: delay / 1000,
            stagger: stagger ? MOTION.stagger : 0,
            clearProps: "transform",
            scrollTrigger: { trigger: el, start: MOTION.start, once: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} id={id} className={className} data-reveal={stagger ? "group" : ""}>
      {children}
    </Tag>
  );
}
