"use client";

/**
 * Admin motion helpers (docs/design/DESIGN.md › Motion, .claude/skills/text-reveal/SKILL.md).
 *
 * The site-wide word reveal runs in /admin for page titles, section headings, labels and static
 * helper text. Everything driven by live Convex data (rows, cards, timelines, counters) is marked
 * `data-reveal="off"` and uses `useLiveFade` instead: one 150ms opacity fade per row, the first
 * time that DOM node exists, never a word replay and never a stagger. Reduced motion: no motion.
 */

import { useRef, type ElementType, type HTMLAttributes, type RefObject } from "react";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { MOTION, MOTION_OK, UI_MOTION } from "@/lib/aura/motion";

/** Marks a DOM node the live-fade hook should fade the first time it shows up. */
const LIVE_ROW = "data-live-row";
const LIVE_SEEN = "data-live-seen";

/**
 * Fades rows that appear inside `ref` (opacity only, `UI_MOTION.rowFade`, no stagger). Rows are
 * the descendants carrying `data-live-row`; each node fades once, so a Convex update that only
 * re-renders existing rows, or reorders them, is silent. `signature` changes whenever the set of
 * rows may have changed (join of the row ids); text edits inside a row never re-trigger it.
 */
export function useLiveFade(ref: RefObject<HTMLElement | null>, signature: string) {
  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const rows = Array.from(root.querySelectorAll<HTMLElement>(`[${LIVE_ROW}]:not([${LIVE_SEEN}])`));
      if (!rows.length) return;
      for (const row of rows) row.setAttribute(LIVE_SEEN, "");
      if (!window.matchMedia(MOTION_OK).matches) return;
      gsap.fromTo(
        rows,
        { opacity: 0 },
        { opacity: 1, duration: UI_MOTION.rowFade.duration, ease: UI_MOTION.rowFade.ease, clearProps: "opacity" },
      );
    },
    { scope: ref, dependencies: [signature] },
  );
}

type PanelProps = HTMLAttributes<HTMLElement> & {
  /** Element to render. Default section. */
  as?: ElementType;
};

/**
 * A card / panel that arrives once: opacity + a 16px rise, 0.45s, when it is 15% into the
 * viewport. Transform and opacity only (no layout shift), never touches pointer events, so the
 * fields inside are usable from the first frame. Use it for panels that mount on the client
 * (after data or auth), not for server-rendered markup that is already painted.
 */
export function Panel({ as: Tag = "section", children, ...rest }: PanelProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          el,
          { opacity: 0, y: MOTION.y },
          {
            opacity: 1,
            y: 0,
            duration: MOTION.reveal,
            ease: MOTION.ease,
            clearProps: "opacity,transform",
            scrollTrigger: { trigger: el, start: MOTION.start, once: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * Menus and dropdown panels: a short opacity + 6px drop on mount (`UI_MOTION.short`, 240ms).
 * Closing unmounts at once, so a tap on the toggle never waits for an animation.
 */
export function Popin({ as: Tag = "div", children, ...rest }: PanelProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          el,
          { opacity: 0, y: -6 },
          {
            opacity: 1,
            y: 0,
            duration: UI_MOTION.short.duration,
            ease: UI_MOTION.short.ease,
            clearProps: "opacity,transform",
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  );
}
