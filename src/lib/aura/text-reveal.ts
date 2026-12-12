/**
 * The engine behind the site-wide text reveal (.claude/skills/text-reveal/SKILL.md,
 * docs/design/DESIGN.md › Motion › Text reveal).
 *
 * Plain DOM + GSAP, no React: the copy it animates is written by dozens of components (and by
 * whatever page gets added next), so the reveal cannot live in any one of them. The controller
 * finds the copy itself, splits it into words on the way in and puts it back the moment the words
 * have landed.
 *
 * Deliberate choices:
 * 1. **Text nodes are moved, never cloned.** Splitting replaces a text node with word spans and
 *    keeps the original node object for the restore, so `<a>` / `<strong>` around it keep their
 *    identity and React keeps its handles on the nodes it owns.
 * 2. **Split on the way in, not up front.** Wrapping a whole page at mount costs a long frame for
 *    copy the visitor may never scroll to.
 * 3. **Restore as soon as the reveal completes.** React owns this text and may rewrite it at any
 *    time (live data, a re-render). Split spans therefore never outlive the ~0.6s animation, and a
 *    `characterData` observer on the detached source nodes restores immediately (before paint) if
 *    React writes into them mid-reveal. Language switches are route-based here (SR and EN are two
 *    root layouts, so the switch is a full page load); there is no translation walker to protect.
 */

import { gsap } from "gsap";
import {
  REVEAL_ACTIVE_ATTR,
  REVEAL_ARMED_ATTR,
  REVEAL_STATE_ATTR,
  REVEAL_WORD_CLASS,
  TEXT_REVEAL,
  type WordPreset,
  type WordPresetName,
} from "@/lib/aura/motion";

type SplitRecord = {
  /** The original text node, detached but alive, waiting for the restore. */
  source: Text;
  /** What replaced it: word spans plus the whitespace between them. */
  parts: ChildNode[];
};

export type Split = { records: SplitRecord[]; words: HTMLElement[] };

type Playing = { finish: () => void };

/** Elements currently mid-reveal (controller or replay), so a second run finishes the first. */
const inFlight = new WeakMap<Element, Playing>();

const isHeading = (element: Element) => /^H[1-6]$/.test(element.tagName);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Per-word blur is the main GPU cost on mid-range phones: only on a fine pointer, never on Save-Data. */
const allowsBlur = () => {
  if (typeof window === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia("(pointer: fine)").matches && !connection?.saveData;
};

const presetFor = (name: WordPresetName, blur: boolean): WordPreset => {
  const preset = TEXT_REVEAL[name];
  return blur ? preset : { ...preset, blur: 0 };
};

/**
 * A flex or grid box lays its children out as boxes, and word spans are children: every `gap`
 * would land between the words. Those lines arrive as one piece instead (block fade).
 */
const laysOutChildrenAsBoxes = (element: Element) => {
  const display = getComputedStyle(element).display;
  return display.includes("flex") || display.includes("grid");
};

/**
 * Text nodes this element is responsible for. A nested candidate (a `<p>` inside an `<li>`) owns
 * its own words, so the outer element animates only the text that is directly its own.
 */
const collectTextNodes = (element: HTMLElement, ownerSelector: string) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue?.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest(TEXT_REVEAL.opaqueSelector)) return NodeFilter.FILTER_REJECT;
      if (parent.closest(`.${REVEAL_WORD_CLASS}`)) return NodeFilter.FILTER_REJECT;
      if (parent.closest(ownerSelector) !== element) return NodeFilter.FILTER_REJECT;
      if (laysOutChildrenAsBoxes(parent)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes: Text[] = [];
  for (let current = walker.nextNode(); current; current = walker.nextNode()) nodes.push(current as Text);
  return nodes;
};

const countWords = (nodes: Text[]) =>
  nodes.reduce((total, node) => total + (node.nodeValue?.trim().split(/\s+/).length ?? 0), 0);

const splitElement = (element: HTMLElement, ownerSelector: string): Split | null => {
  const nodes = collectTextNodes(element, ownerSelector);
  if (!nodes.length || countWords(nodes) > TEXT_REVEAL.maxWords) return null;

  const records: SplitRecord[] = [];
  const words: HTMLElement[] = [];

  for (const node of nodes) {
    const parent = node.parentNode;
    if (!parent) continue;
    const fragment = document.createDocumentFragment();
    const parts: ChildNode[] = [];
    // Whitespace stays its own text node between the spans: a trailing space inside an
    // inline-block collapses, and the line would lose its gaps.
    for (const token of (node.nodeValue ?? "").split(/(\s+)/)) {
      if (!token) continue;
      if (/^\s+$/.test(token)) {
        const space = document.createTextNode(token);
        parts.push(space);
        fragment.append(space);
        continue;
      }
      const span = document.createElement("span");
      span.className = REVEAL_WORD_CLASS;
      span.textContent = token;
      parts.push(span);
      words.push(span);
      fragment.append(span);
    }
    parent.replaceChild(fragment, node);
    records.push({ source: node, parts });
  }

  return words.length ? { records, words } : null;
};

const restoreElement = (_element: HTMLElement, split: Split) => {
  for (const { source, parts } of split.records) {
    const anchor = parts[0];
    anchor?.parentNode?.insertBefore(source, anchor);
    parts.forEach((part) => part.remove());
  }
};

/**
 * The same split the controller uses, for copy that owns its own reveal (see `replayWords`).
 * Never roll a local splitter: the contract (move, never clone; restore before React writes) has
 * to hold everywhere. Pair every call with `restoreWords`.
 */
export const splitWords = (element: HTMLElement) => splitElement(element, TEXT_REVEAL.candidateSelector);

/** Undo a `splitWords`, handing the element its original text nodes back. */
export const restoreWords = (element: HTMLElement, split: Split) => restoreElement(element, split);

type PlayOptions = {
  preset: WordPreset;
  ownerSelector: string;
  delay?: number;
  onDone?: () => void;
};

/**
 * Reveal one element: split → words arrive out of order → restore. Falls back to one fade for the
 * whole element when there is nothing worth splitting (past maxWords, or a flex/grid line).
 */
const playElement = (element: HTMLElement, { preset, ownerSelector, delay = 0, onDone }: PlayOptions) => {
  inFlight.get(element)?.finish();

  const split = splitElement(element, ownerSelector);

  if (!split) {
    if (!element.textContent?.trim() && !element.querySelector("img, svg")) {
      onDone?.();
      return;
    }
    const tween = gsap.fromTo(
      element,
      { opacity: 0, y: TEXT_REVEAL.block.y },
      {
        opacity: 1,
        y: 0,
        delay,
        duration: TEXT_REVEAL.block.duration,
        ease: TEXT_REVEAL.block.ease,
        clearProps: "opacity,transform",
        onComplete: () => finish(),
      },
    );
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (tween.isActive() || tween.progress() < 1) {
        tween.kill();
        gsap.set(element, { clearProps: "opacity,transform" });
      }
      inFlight.delete(element);
      onDone?.();
    };
    inFlight.set(element, { finish });
    return;
  }

  const amount = Math.min(preset.staggerMax, preset.staggerEach * Math.max(split.words.length - 1, 0));
  const withBlur = preset.blur > 0;

  let done = false;
  const guard = new MutationObserver(() => finish());
  const finish = () => {
    if (done) return;
    done = true;
    guard.disconnect();
    tween.kill();
    restoreElement(element, split);
    inFlight.delete(element);
    onDone?.();
  };

  const tween = gsap.fromTo(
    split.words,
    {
      opacity: 0,
      yPercent: preset.yPercent,
      ...(withBlur ? { filter: `blur(${preset.blur}px)` } : {}),
    },
    {
      opacity: 1,
      yPercent: 0,
      ...(withBlur ? { filter: "blur(0px)" } : {}),
      delay,
      duration: preset.duration,
      ease: preset.ease,
      // Shuffled arrival: the line assembles out of order instead of typing left to right.
      // `amount` caps the spread, so word count does not change how long the line takes.
      stagger: { amount, from: "random" },
      onComplete: () => finish(),
    },
  );

  // React may rewrite the (detached) source text mid-reveal: put it back at once, before paint.
  for (const record of split.records) guard.observe(record.source, { characterData: true });
  inFlight.set(element, { finish });
};

// ---------------------------------------------------------------------------------------------
// Replays: chrome and overlays that the site-wide pass skips (dialogs, sheets, the drawer, the
// viewer) still arrive word by word, on their own clock, every time they appear.
// ---------------------------------------------------------------------------------------------

export type Replay = { revert: () => void };

type ReplayOptions = {
  /** Preset for every line, or "auto": headings → heading, copy → body, controls → chrome. */
  preset?: WordPresetName | "auto";
  /** Which elements inside the container count as lines. Default: every candidate. */
  selector?: string;
  /** Lines past this are left alone (long lists). */
  maxLines?: number;
};

/**
 * Replay the word reveal on everything inside `container` (the container itself included when it
 * matches). Call it in a layout effect (useGSAP) right after the content mounts or opens: the
 * words are split and set to opacity 0 before the browser paints, so nothing blinks.
 */
export function replayWords(container: HTMLElement, { preset = "chrome", selector, maxLines = 24 }: ReplayOptions = {}): Replay | null {
  if (prefersReducedMotion()) return null;

  const ownerSelector = selector ?? TEXT_REVEAL.candidateSelector;
  const excluded = `[data-replay='off'], [aria-live], .${REVEAL_WORD_CLASS}`;
  const lines = [container, ...container.querySelectorAll<HTMLElement>(ownerSelector)]
    .filter((el) => el.matches(ownerSelector))
    .filter((el) => !el.closest(excluded) && !el.closest(TEXT_REVEAL.opaqueSelector))
    .filter((el) => el.getClientRects().length > 0)
    .slice(0, maxLines);
  if (!lines.length) return null;

  const blur = allowsBlur();
  lines.forEach((el, i) => {
    const name: WordPresetName =
      preset !== "auto" ? preset : isHeading(el) ? "heading" : el.matches(TEXT_REVEAL.copySelector) ? "body" : "chrome";
    playElement(el, {
      preset: presetFor(name, blur),
      ownerSelector,
      delay: Math.min(i * TEXT_REVEAL.lineGap, TEXT_REVEAL.lineGapMax),
    });
  });

  return {
    revert: () => lines.forEach((el) => inFlight.get(el)?.finish()),
  };
}

// ---------------------------------------------------------------------------------------------
// The site-wide controller (mounted once by TextRevealGlobal in RootShell).
// ---------------------------------------------------------------------------------------------

let disarmTimer: number | undefined;

export function createTextReveal({ reducedMotion }: { reducedMotion: boolean }) {
  const html = document.documentElement;
  const root = document.body;

  const known = new WeakSet<Element>();
  const pending = new Set<HTMLElement>();
  const playing = new Set<HTMLElement>();

  let intersection: IntersectionObserver | null = null;
  let mutation: MutationObserver | null = null;
  let scanFrame = 0;
  let scrollFrame = 0;
  let cancelStart: () => void = () => {};
  let stopped = false;
  const blur = allowsBlur();

  const settle = (element: HTMLElement) => {
    pending.delete(element);
    element.setAttribute(REVEAL_STATE_ATTR, "on");
  };

  const reveal = (element: HTMLElement) => {
    intersection?.unobserve(element);
    settle(element);
    const name: WordPresetName = !element.matches(TEXT_REVEAL.copySelector)
      ? "chrome"
      : isHeading(element)
        ? "heading"
        : "body";
    playing.add(element);
    playElement(element, {
      preset: presetFor(name, blur),
      ownerSelector: TEXT_REVEAL.candidateSelector,
      onDone: () => playing.delete(element),
    });
  };

  const isRevealable = (element: HTMLElement) =>
    !element.closest(TEXT_REVEAL.skipSelector) && !element.closest(TEXT_REVEAL.opaqueSelector);

  /**
   * Fixed chrome (the floating WhatsApp button) never scrolls, so a spot in the bottom band of
   * the viewport would never travel `enterRatio` in: it is revealed as soon as it is found.
   */
  const isFixed = (element: HTMLElement) => {
    for (let node: Element | null = element; node && node !== root; node = (node as HTMLElement).offsetParent) {
      if (getComputedStyle(node).position === "fixed") return true;
      if (!(node as HTMLElement).offsetParent && node !== element) break;
    }
    return getComputedStyle(element).position === "fixed";
  };

  /**
   * The last screenful can never travel `enterRatio` into the viewport: there is no scroll left.
   * Once the document is scrolled to the end (or cannot scroll at all), whatever is still pending
   * gets its reveal.
   */
  const flushAtDocumentEnd = () => {
    if (!pending.size) return;
    const distanceToEnd = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
    if (distanceToEnd > 2) return;
    for (const element of [...pending]) reveal(element);
  };

  const scan = () => {
    if (stopped || !intersection) return;
    for (const element of root.querySelectorAll<HTMLElement>(TEXT_REVEAL.candidateSelector)) {
      if (known.has(element)) continue;
      known.add(element);
      // Skipped copy is excluded from the hiding rule by the same selectors: already visible.
      if (!isRevealable(element)) continue;
      element.setAttribute(REVEAL_STATE_ATTR, "pending");
      pending.add(element);
      if (isFixed(element)) {
        reveal(element);
        continue;
      }
      intersection.observe(element);
    }
    flushAtDocumentEnd();
  };

  const scanSoon = () => {
    if (stopped || scanFrame) return;
    scanFrame = window.requestAnimationFrame(() => {
      scanFrame = 0;
      scan();
    });
  };

  const onScroll = () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      flushAtDocumentEnd();
    });
  };

  const start = () => {
    window.clearTimeout(disarmTimer);
    html.setAttribute(REVEAL_ACTIVE_ATTR, "true");

    // Reduced motion, or the watchdog already gave up and the copy is on screen: leave it alone.
    if (reducedMotion || html.getAttribute(REVEAL_ARMED_ATTR) !== "armed") {
      html.removeAttribute(REVEAL_ARMED_ATTR);
      return;
    }

    intersection = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) reveal(entry.target as HTMLElement);
      },
      // Shrinking the root from the bottom turns "touching the fold" into "15% of the way in".
      { rootMargin: `0px 0px -${Math.round(TEXT_REVEAL.enterRatio * 100)}% 0px`, threshold: 0 },
    );

    // Route changes and anything else that adds copy. Narrow on purpose: our own word spans are
    // the loudest source of mutations, and re-scanning on them would cost a query per line.
    mutation = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          const element = node as Element;
          if (element.classList.contains(REVEAL_WORD_CLASS)) continue;
          if (element.matches(TEXT_REVEAL.candidateSelector) || element.querySelector(TEXT_REVEAL.candidateSelector)) {
            scanSoon();
            return;
          }
        }
      }
    });
    mutation.observe(root, { childList: true, subtree: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // One idle beat before the first split, so React has finished hydrating what it streamed.
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(() => scan(), { timeout: 150 });
      cancelStart = () => window.cancelIdleCallback(handle);
    } else {
      const handle = window.setTimeout(scan, 1);
      cancelStart = () => window.clearTimeout(handle);
    }
  };

  const stop = () => {
    stopped = true;
    if (scanFrame) window.cancelAnimationFrame(scanFrame);
    if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    cancelStart();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    intersection?.disconnect();
    mutation?.disconnect();
    intersection = null;
    mutation = null;

    for (const element of [...playing]) inFlight.get(element)?.finish();
    playing.clear();
    for (const element of pending) element.removeAttribute(REVEAL_STATE_ATTR);
    pending.clear();

    // Whatever never got its turn must not stay hidden. Deferred, so a remount in the same tick
    // (React strict mode, a reduced-motion toggle) keeps the page armed.
    window.clearTimeout(disarmTimer);
    disarmTimer = window.setTimeout(() => {
      html.removeAttribute(REVEAL_ARMED_ATTR);
      html.removeAttribute(REVEAL_ACTIVE_ATTR);
    }, 0);
  };

  return { start, stop };
}
