---
name: text-reveal
description: The site-wide word-by-word text reveal of Aura Voždovac - every headline, paragraph, list item, label, button and link on the marketing pages and /admin arrives word by word, in random order, lifted (and blurred on desktop), as it crosses into the viewport; dialogs, sheets, the drawer and the viewer replay it on their own clock. Use whenever adding or editing user-facing copy, building a new section, page or component, animating text, opening/closing an overlay, or debugging copy that stays invisible, flashes before it animates, or appears un-animated. Covers the CSS/JS contract in src/lib/aura/motion.ts (TEXT_REVEAL) and src/lib/aura/text-reveal.ts, the data-reveal="off" opt-out, and useWordReplay for components that replay the reveal.
---

# Text reveal

**Every line of copy on this site arrives word by word.** Headlines, paragraphs, list items, labels, buttons, links - on every marketing page (SR and EN) and in /admin, as it crosses into the viewport. There is nothing to wire up on new copy: write plain semantic markup and it is covered. This skill exists so you know what already handles it, and so you do not break it.

## The one rule

**Do not write a text entrance animation.** Do not fade a headline in, do not stagger a paragraph, do not reach for SplitText, do not roll a splitter, do not wrap pure copy in `<Reveal>` or `data-intro`. The site has one, it runs on everything, and a second one on the same element means two animations fighting over one opacity. `<Reveal>` / `PageIntro` are for non-text elements (images, cards, icons, form fields, media).

If you are adding copy: write the markup. Done.

## What is covered, automatically

`src/lib/aura/motion.ts` → `TEXT_REVEAL.candidateSelector`:

- copy: `h1`–`h6`, `p`, `li`, `dt`, `dd`, `blockquote`, `figcaption`, any `span` not inside copy or a control, anything marked `data-reveal="text"` (heading / body presets)
- control text that is a line of its own: `a`, `button`, `label`, `legend`, `summary`, `th`, `td` not inside copy (quick `chrome` preset)

**Text that carries no tag** - a bare `<div>` holding a number - is *not* covered. Give it a real tag, or mark it `data-reveal="text"`.

Copy past `TEXT_REVEAL.maxWords` (60) fades as one block instead of splitting, and a line inside a flex or grid box does the same - word spans in a flex container become flex items and every `gap` lands between the words. A button whose label sits in a `<span>` still splits (the span is not flex).

Timing (≤ ~0.6s end to end, audience 40–65): heading 0.42s + ≤0.18s spread, body 0.38s + ≤0.16s, chrome 0.28s + ≤0.10s, block 0.4s. Blur only with a fine pointer and without Save-Data (per-word blur is the GPU cost on mid-range Android).

## How it works

`TextRevealGlobal` (`src/components/sites/auravozdovac/TextRevealGlobal.tsx`) mounts once in `RootShell` and renders nothing. RootShell inlines the stylesheet from `buildTextRevealCss()` and `TEXT_REVEAL_ARM_SCRIPT` in `<head>`: the script arms `<html data-text-reveal="armed">` before the body parses (only when motion is allowed) and a 2.5s watchdog disarms it if the controller never mounts, so no-JS clients and broken bundles get plain copy. One `IntersectionObserver` with the root shrunk from the bottom by `enterRatio` fires each element once, 15% into the viewport; the last screenful is flushed at the document end. The splitter **moves** the original text node into word spans - never clones it - and **restores it the moment the words land**: React owns this text and may rewrite it, so split spans never outlive the animation, and a `characterData` observer restores early if React writes mid-reveal.

SR and EN are two root layouts (`app/(sr)` and `app/en`), so a language switch is a full page load: there is no client translation walker to protect, and nothing is left split afterwards.

Architecture notes: `docs/design/DESIGN.md` → Motion → "Text reveal". Read them before changing any of it.

## Opting out - and what you owe when you do

`data-reveal="off"` on any subtree takes it out of the site-wide pass. `TEXT_REVEAL.skipSelector` already skips `dialog`, `[role=dialog]`, `[aria-live]`, `[data-site-header]` (the site and viewer headers, visible at first paint - never hide navigation behind hydration) and the whole viewer root (`.aura-viewer` carries `data-reveal="off"`). It is correct in two cases:

1. **Chrome that appears later or must be readable at once** - dialogs, sheets, the drawer, the viewer, live data (rows that update from filters or Convex).
2. **Copy whose opacity another animation already owns** - `Counter` (counts up its own text).

Case 1 comes with a debt: **the copy still has to arrive word by word when it appears.** Use `useWordReplay(ref, { active, deps, preset })` from `src/hooks/useWordReplay.ts` (or `replayWords` from `src/lib/aura/text-reveal.ts`) - never a local splitter. It runs in useGSAP's layout effect, so words are split and hidden before the browser paints the newly opened content, and cleanup restores the text. Reference implementations: the mobile drawer (items replay on every open) and the viewer sheets. Live data is the exception: rows after a filter change get at most a 150ms opacity fade (`UI_MOTION.rowFade`), never a word replay. `data-replay="off"` excludes a subtree from replays.

## The four things that break it

1. **Splitting without restoring.** Use `replayWords`/`useWordReplay` (they restore on completion and on cleanup) or pair every `splitWords` with `restoreWords`.
2. **`autoAlpha` on copy.** It writes `visibility: hidden` and takes the copy out of the accessibility tree; words animate plain `opacity`.
3. **Hiding copy from CSS on your own.** The hiding rule is generated from the shared selectors so anything hidden is guaranteed to have something that reveals it. A hand-written `opacity: 0` has no such guarantee.
4. **Cloning text nodes.** Clone and React loses the node it thinks it owns, and every handler on the cloned subtree is dead. Move it.

## Checking your work

Load the page and, after scrolling it end to end, this must return nothing:

```js
[...document.querySelectorAll('*')].filter(e => e.offsetParent && e.textContent.trim() && getComputedStyle(e).opacity === '0')
```

Anything listed is copy the CSS hid and nothing revealed. Also confirm `[data-reveal-state="pending"]` is empty at the bottom of the page, that `.reveal-word` is zero once everything has landed (and after a language switch), and that the console has no hydration errors. `e2e/text-reveal.spec.ts` runs all of this on every page in SR and EN, with reduced motion too.
