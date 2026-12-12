/**
 * Motion config: every timing on the site comes from here (docs/design/DESIGN.md › Motion).
 *
 * Server-safe on purpose: no GSAP import and no "use client", so `RootShell` (a server
 * component) can inline the text-reveal stylesheet and arming script built below. GSAP itself,
 * with its plugins registered, lives in `src/lib/aura/gsap.ts`.
 *
 * Guardrails (audience 40–65): fast, never blocking taps or scrolling, transform/opacity only,
 * each element reveals once, server markup is complete and readable without JS, and
 * `prefers-reduced-motion: reduce` means no motion at all.
 */

/** Page entrances and scroll reveals of non-text elements (images, cards, icons, buttons, fields). */
export const MOTION = {
  /** PageIntro actions (buttons, links in the hero). */
  entrance: 0.5,
  /** PageIntro hero photo / video: opacity + scale 1.06 → 1. */
  entranceMedia: 1.2,
  /** Scroll reveal of an element or a group (`<Reveal>`). */
  reveal: 0.45,
  stagger: 0.06,
  y: 16,
  ease: "power3.out",
  /** ScrollTrigger start: 15% into the viewport, the same moment the text reveal fires. */
  start: "top 85%",
} as const;

/** UI motion (DESIGN.md › Motion): things that open, close or move. Seconds, GSAP eases. */
export const UI_MOTION = {
  /** Hover, press, chip toggle, pill indicator. */
  micro: { duration: 0.15, ease: "power2.out" },
  /** Tooltip, popover, legend, floor markers coming back. */
  short: { duration: 0.24, ease: "power3.out" },
  /** Panel / sheet / drawer / modal in. */
  panelIn: { duration: 0.42, ease: "power3.out" },
  /** Panel / sheet / drawer / modal out. */
  panelOut: { duration: 0.28, ease: "power2.in" },
  /** Rows that appear after a live data change (filters): a fade, never a word replay. */
  rowFade: { duration: 0.15, ease: "power1.out" },
} as const;

/** Everything that moves goes inside this query; reduced motion keeps the server-rendered state. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

// ---------------------------------------------------------------------------------------------
// Text reveal (src/lib/aura/text-reveal.ts, .claude/skills/text-reveal/SKILL.md)
//
// The two selector strings below are the contract between the CSS that hides copy before first
// paint and the controller that reveals it: `buildTextRevealCss()` compiles them into the
// stylesheet RootShell inlines, and the controller matches the same strings, so nothing can be
// hidden that the controller does not know how to bring back.
// ---------------------------------------------------------------------------------------------

/** Copy whose whole reason to exist is text. */
const BLOCK_COPY = "h1, h2, h3, h4, h5, h6, p, li, dt, dd, blockquote, figcaption";

/** Controls and cells: lines of text of their own when they do not sit inside copy. */
const CONTROL_TAGS = "a, button, label, legend, summary, th, td";

/**
 * Elements a `<span>` (or a control) may sit inside without being a line of its own: a span in a
 * paragraph is part of that sentence, a link in a list item belongs to the item. This is also what
 * stops the splitter's own word spans from being treated as new copy.
 */
const INLINE_HOSTS = `${BLOCK_COPY}, ${CONTROL_TAGS}`;

/** Standalone text: a `<span>` with no copy element or control above it (labels, captions). */
const STANDALONE_TEXT = `span:not(:is(${INLINE_HOSTS}) *)`;

/** A control whose text is its own line: not inside copy and not inside another control. */
const CONTROL_LINES = `:is(${CONTROL_TAGS}):not(:is(${INLINE_HOSTS}) *)`;

export type WordPreset = {
  /** Per word. */
  duration: number;
  /** px, only where blur is cheap (fine pointer, no Save-Data). */
  blur: number;
  yPercent: number;
  /** Per-word spacing before the cap below. */
  staggerEach: number;
  /** Total spread ceiling, so a long line still lands together. duration + staggerMax ≤ ~0.6s. */
  staggerMax: number;
  ease: string;
};

export const TEXT_REVEAL = {
  /** Copy (block elements and standalone spans) and `data-reveal="text"`. */
  copySelector: `${BLOCK_COPY}, ${STANDALONE_TEXT}, [data-reveal='text']`,
  /** Control text that is its own line (buttons, links, labels, table cells). Quick preset. */
  controlSelector: CONTROL_LINES,
  /** Both, for the CSS hide rule and the scan. */
  candidateSelector: `${BLOCK_COPY}, ${STANDALONE_TEXT}, [data-reveal='text'], ${CONTROL_LINES}`,

  /**
   * Subtrees the site-wide pass leaves alone. Either something else owns the copy's opacity and
   * replays it on its own clock (dialogs, sheets, the drawer, the viewer: `replayWords`), or it is
   * visible at first paint and must never hide behind hydration (`data-site-header`), or it is
   * live (aria-live) or the splitter's own output. Matching an element or any ancestor opts out.
   */
  skipSelector:
    "dialog, [role='dialog'], [aria-live], [data-site-header], [data-reveal='off'], .reveal-word",

  /** Never split inside these: the word spans would break their meaning. */
  opaqueSelector: "script, style, code, pre, svg, canvas, textarea, input, select, option, img, video",

  /** Copy fires once it is this share of the viewport height in from the bottom edge. */
  enterRatio: 0.15,

  /** Past this word count a block fades as one piece instead of splitting. */
  maxWords: 60,

  /** Headlines: blurred (where cheap), lifted, out of order. ≤ 0.6s end to end. */
  heading: { duration: 0.42, blur: 8, yPercent: 18, staggerEach: 0.03, staggerMax: 0.18, ease: "power3.out" },
  /** Body copy: the same idea, dialled down so it reads as texture. */
  body: { duration: 0.38, blur: 5, yPercent: 12, staggerEach: 0.02, staggerMax: 0.16, ease: "power3.out" },
  /** Buttons, links, labels, nav and every replay in chrome (drawer, sheets, pills, legend). */
  chrome: { duration: 0.28, blur: 3, yPercent: 10, staggerEach: 0.012, staggerMax: 0.1, ease: "power2.out" },
  /** Replays: delay between consecutive lines (drawer items), capped so the set lands ≤ ~0.5s. */
  lineGap: 0.03,
  lineGapMax: 0.14,

  /** The fallback for copy past `maxWords`, or a line inside a flex/grid box. */
  block: { duration: 0.4, y: 12, ease: "power3.out" },
} as const;

export type WordPresetName = "heading" | "body" | "chrome";

/** Class put on every split word. Styled in globals.css. */
export const REVEAL_WORD_CLASS = "reveal-word";

/** Set on `<html>` by the arming script; every motion pre-hide keys off it. */
export const REVEAL_ARMED_ATTR = "data-text-reveal";

/** Set on `<html>` by the controller so the arming watchdog knows JS is alive. */
export const REVEAL_ACTIVE_ATTR = "data-text-reveal-active";

/** Per-element state: `pending` (observed, still hidden) → `on` (revealed). */
export const REVEAL_STATE_ATTR = "data-reveal-state";

/** How long the arming script waits for the controller before it gives up and shows everything. */
export const REVEAL_WATCHDOG_MS = 2500;

const not = (selector: string) => `:not(:is(${selector})):not(:is(${selector}) *)`;

/**
 * The stylesheet RootShell inlines. It hides revealable copy before first paint (a JS-side hide
 * would flash the finished text first) and only applies while `<html>` is armed, so clients
 * without JS, and anyone whose controller failed to mount within the watchdog, see plain copy.
 */
export const buildTextRevealCss = () => {
  const armed = `html[${REVEAL_ARMED_ATTR}="armed"]`;
  const hidden = `${armed} body :is(${TEXT_REVEAL.candidateSelector})${not(TEXT_REVEAL.skipSelector)}:not([${REVEAL_STATE_ATTR}="on"])`;
  return `${hidden}{opacity:0}@media (prefers-reduced-motion:reduce){${hidden}{opacity:1}}`;
};

/** The arming script, inlined in `<head>` so it runs before the copy parses. */
export const TEXT_REVEAL_ARM_SCRIPT = `(function(){var d=document.documentElement;d.classList.add("js");if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.setAttribute("${REVEAL_ARMED_ATTR}","armed");setTimeout(function(){if(!d.hasAttribute("${REVEAL_ACTIVE_ATTR}")){d.removeAttribute("${REVEAL_ARMED_ATTR}")}},${REVEAL_WATCHDOG_MS})})()`;
