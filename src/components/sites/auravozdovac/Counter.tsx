"use client";

import { useRef } from "react";
import { MOTION, MOTION_OK } from "@/lib/aura/motion";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import type { Locale } from "@/lib/aura/nav";

type CounterProps = {
  value: number;
  suffix?: string;
  /** Stagger delay in milliseconds before counting starts. */
  delay?: number;
  locale: Locale;
  className?: string;
};

/**
 * Count-up figure (o-nama: 5 / 165 / 15.000+, home: 3 / 200+ / 300+). The server renders the
 * final value, so the figure is right with scripts off and under reduced motion; with motion
 * allowed it counts up once when it scrolls into view. sr-RS renders 15.000, en-US 15,000.
 */
export function Counter({ value, suffix = "", delay = 0, locale, className }: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = new Intl.NumberFormat(locale === "sr" ? "sr-RS" : "en-US");

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const state = { v: 0 };
        el.textContent = `${fmt.format(0)}${suffix}`;
        gsap.to(state, {
          v: value,
          duration: 1.6,
          delay: delay / 1000,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: MOTION.start, once: true },
          onUpdate: () => {
            el.textContent = `${fmt.format(Math.round(state.v))}${suffix}`;
          },
        });
        return () => {
          el.textContent = `${fmt.format(value)}${suffix}`;
        };
      });
      return () => mm.revert();
    },
    { dependencies: [value, suffix, delay, locale] },
  );

  return (
    <span ref={ref} className={className} data-reveal="off">
      {fmt.format(value)}
      {suffix}
    </span>
  );
}
