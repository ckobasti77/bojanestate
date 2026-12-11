# Audit: mobile apartment viewer (/stanovi), before the mobile rework

**Date:** 2026-12-12
**Live site:** https://bojanestate.vercel.app (`main`, commit 9f87b95)
**Audience:** buyers aged 40–65, often not tech-savvy. Mobile is the primary version.
**Skills used:** ui-ux-pro-max (UX rule search), impeccable (`audit` playbook plus the source detector), design-dna (`docs/design/design-dna.json`).

## Evidence
- **Screenshots and report:** `scripts/mobile-audit.mjs` drives Chromium with Playwright (`isMobile` and `hasTouch`, DPR 2, Android Chrome UA).
  - Viewports: 360×740, 390×844, 412×915, 844×390 landscape.
  - Font scale: 100%, plus 130% at 360 and 412.
  - Output: `docs/design-references/mobile-audit/before/*.jpg` and `report.json`. The report lists visible controls under 48×48, visible text under 15 px, horizontal overflow, and hotspot sizes.
- **Performance:** turning the building through the "Sledeća strana" button with the CPU throttled 4× in Chromium. The numbers are rAF intervals.
- **Gestures:** read from the code in `Stage.tsx`. Synthesized touch for the new engine lives in `e2e/`. This audit did not run on a physical device.
- **WebKit:** not run, because the host lacks `libavif16` and `libmanette`.

## Audit health score

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 2 | 14.7 px and 13.3 px text all over the controls. The legend is hidden behind a button. The compass's meaning is visual only. |
| 2 | Performance | 2 | `blur-2xl` covers the full stage, and 18 px backdrop blur sits under every bar and sheet. Every 1920 px frame is about 134 KB and is prefetched. p95 is 50 ms at 4× CPU. |
| 3 | Theming | 4 | Everything comes from the `--aura-*` tokens. No hard-coded colours. |
| 4 | Responsive design | 1 | At 130% font the bottom bar loses the "Lista" control. A swipe pans before it turns the building. Targets are 36–44 px. Hotspots are as small as 32 px. |
| 5 | Implementation integrity | 3 | The system is coherent. One detector warning is a false positive: `Stage.tsx:676`, an `<img>` without `src`, which is filled at runtime and has opacity 0. |
| **Total** | | **12/20** | **Acceptable: significant work needed on mobile** |

**Implementation integrity verdict: pass.** The viewer is a product-specific system: a shared frame for the still, the orbit canvas and the SVG hotspots, with tokens throughout. The failures are mobile ergonomics, not drift.

## Findings

### P0: blocking
1. **A horizontal swipe pans the facade instead of turning the building.**
   - Location: `Stage.tsx:534–549` (`mode: "pan"`), with `minScale = TAP_PX / medianUnitHeight` at `:244`.
   - At every portrait size the facade is wider than the screen, so the first swipe pans. The building only turns after overscrolling 24 px past the edge.
   - The hint has to explain this model: "Prevucite fasadu, na ivici se zgrada okreće". People read it as "horizontal scrolling" and cannot find how to turn the building. One gesture carries two meanings, depending on an edge they cannot see.
   - Fix: a swipe always turns the building. Pan only while zoomed.
2. **The bottom bar overflows at 130% font.** At 360×740 and 412×915, only the "Zgrada" icon fits. "Lista" and "Filteri" are pushed off the screen (`360x740-font130-1-viewer.jpg`), so the list path is gone. The bar has a fixed height of 64 px (`MOBILE_BAR_H`) and a fixed width for the side label (`w-28`).

### P1: major
3. **Touch targets are below 48 px** (Android 48 dp). On the 360 viewer:
   - Zgrada and Lista are 40×36 px. They are also icon-only, with an `sr-only` label.
   - Filteri is 46×40 px, WhatsApp 40×40 px.
   - Prev/next, the menu and the compass side buttons are 44×44 px.
   - The list sort chips are 40 px tall.
   - Units on the facade are at least 32 px and 44 px at the median; at a pure fit they would be about 22 px.
4. **Text is too small for this audience.**
   - 14.7 px (`text-aura-sm`) in every control label, every list row ("A1-001", "Prizemlje", "3 sobe", "58,25 m²", "191.999 €"), the hint, the legend and filters.
   - 13.3 px (`text-aura-xs`) for the side direction ("Jug").
   - The list has 37–55 runs under 15 px per screen.
5. **Colour carries meaning, but the legend is hidden** behind "Prikaži legendu" (`Legend.tsx:89–101`). DESIGN.md itself says the legend is always on screen, because room colours are below 3:1 over the beige facade.
6. **The compass is not self-explanatory.** It is an 88 px ring with "S", a tiny building and three 44 px dots on the rim (`Compass.tsx`). It duplicates prev/next without words. The current side's name sits in the bottom bar, far from it.
7. **The unit sheet's actions are thin.**
   - The only action is "Pošalji upit". There is no "Pozovi" or "WhatsApp", which is how this audience actually reaches the sales team.
   - Close is an X without text (`UnitPanel.tsx:314–321`).
   - At peek, the meta row ("2 sobe · 3. sprat") is 16 px in muted ink, with no labels.
8. **The list rows are dense.** Four columns of 14.7 px on a 360 px row, with the status in faint ink for sold rows (`UnitList.tsx:117–135`). Sorting uses 40 px chips.
9. **The area filter is a dual-thumb slider** with 24 px thumbs (`Filters.tsx:14–29`). That is hard for older hands, and there is no non-drag alternative apart from the floor selects (WCAG 2.5.7, dragging movements).
10. **The full-screen blur costs too much on mid-range Android.**
    - The ambient `<img>` uses `blur-2xl scale-110` (`Stage.tsx:657`) and repaints whenever the side changes.
    - The bars and sheets use `backdrop-blur-[18px]` over a canvas that redraws at 60 fps while turning.
    - With the CPU throttled 4×, a turn measures p50 16.7 ms, p95 50 ms and max 83 ms, with 2 frames over 50 ms (all three portrait sizes).
11. **Media is not sized for phones.**
    - Posters and 121 orbit frames are 1920×1080 at about 134 KB each, from `images.lumiere.onreman.com`. There is no srcset.
    - Prefetching the segments next to the current side downloads up to about 120 frames: about 16 MB, and about 1 GB decoded at full size.
    - At 360 CSS px × DPR 3, about 1080 px wide is enough.

### P2: minor
12. **Scroll and gesture conflicts.**
    - The stage uses `touch-action: pan-y pinch-zoom` (`Stage.tsx:641`), so the browser's pinch zooms the whole page, chrome included, not the building.
    - No `overscroll-behavior` is set anywhere. A downward drag on the stage can trigger pull-to-refresh, and the horizontal overscroll can trigger Chrome's history swipe.
    - `viewport-fit=cover` is not set, so `env(safe-area-inset-*)` is 0 on iOS.
13. **The hint covers the building** at 130% (three lines over the lower floors). It only goes away on interaction, never on a button tap.
14. **The heading of the unit sheet shows a copper focus box** after it opens (`UnitPanel.tsx:172`). The heading gets focus with a visible ring on touch, which looks like an input.

### P3: polish
15. The fade `<img>` without `src` (`Stage.tsx:676`) triggers the broken-image detector. It is harmless, but should get a transparent placeholder.

## Patterns
- **Desktop-first sizing on mobile.** Controls follow the desktop 36–44 px rule. Mobile needs its own scale: 48 px and 15/17/18 px text.
- **Hidden-first disclosure.** The legend, the filter labels (icon-only), and the side direction as a 13 px caption.
- **Fixed chrome heights** (`MOBILE_BAR_H`, `top-[68px]`, `top-[76px]`). The layout constants assume 100% font.

## Positive findings
- One token system with semantic names. Status is never colour alone: it is a pattern plus a word.
- The still, the orbit canvas and the hotspots share one transformed box: polygons never drift. A good base for zoom.
- `selectUnit` already pushes history, so the back gesture closes the unit sheet.
- Reduced motion is respected (crossfade ≤ 150 ms). Save-Data skips the frame prefetch.
- No horizontal page overflow at any size (`overflowX = 0` everywhere).
- EnquireModal inputs are 48 px tall with 16 px text and visible labels.

## Decision (with the user, 2026-12-12): model A, "Zgrada + lift"
**Gestures**
- One gesture means one thing. A horizontal swipe always turns the building, with orbit frames that follow the finger and a snap at the end.
- Each side fits its own width, and the zoom blends during the turn. The wide Ulica side zooms out; the narrow Bočna fasada side shows larger.
- Pinch and double-tap zoom. Only while zoomed does one finger pan. A "Vrati ceo prikaz" button resets the view.

**Controls**
- Elevator-style floor buttons (P–7) on the right. Choosing a floor highlights it on the building and opens a sheet with big rows for that floor's apartments.
- Tapping the building picks the nearest unit generously. "Susedni stan" buttons in the unit sheet correct a near miss.
- Three named side buttons: Ulica · Bočna fasada · Dvorište. They replace the compass on mobile.
- A compact legend that is always visible.
- A one-time animated hint.

This audit does not contradict the model. Findings 1, 2, 5, 6 and 12 are what it removes.

---

## After the rework (branch `mobile-and-login-fixes`, 2026-12-12)

**Evidence**
- Production build (`next start`) on :3100.
- Screenshots and report: `docs/design-references/mobile-audit/after/`, same script and viewports as before.
- E2E: `e2e/viewer-mobile.spec.ts` with real touch through CDP `Input.dispatchTouchEvent`. 7 tests × 5 projects (360×740, 390×844, 412×915, 844×390 landscape, 360×740 at 130% font): **35/35 pass**.

| Metric | Before | After |
|---|---|---|
| Controls under 48 px: viewer / unit / list / filters | 12 / 15 / 10 / 21 | 0 / 0 / 0 / 0, at every size and at 130% |
| Text runs under 15 px: viewer / list / filters (360) | 8 / 37 / 47 | 0 / 0 / 0 |
| Horizontal page overflow | 0 | 0 |
| Turn at 4× CPU throttling (p50 / p95 / max) | 16.7 / 50 / 83 ms, 2 frames over 50 ms | 16.7 / 16.8 / 33 ms, 0 frames over 50 ms |
| "Lista" reachable at 130% font | no (pushed off screen) | yes |
| Swipe meaning | pans first, turns only at the edge | always turns (e2e: a short swipe springs back with no residual pan; a full swipe changes `strana`) |

**What the e2e tests prove** (each at all 5 sizes):
- A swipe turns the building and never pans it. The narrow side is shown larger than the wide one (dynamic zoom).
- Pinch zooms in; one finger then pans without changing the side; "Vrati ceo prikaz" returns to the exact fit.
- Double tap zooms in, and a second double tap zooms out.
- Floor, then apartment, takes 2 taps. The sheet has "Pošalji upit", `tel:` and a WhatsApp link with prefilled text.
- `history.back()`, which is what the system back gesture does, closes the unit sheet, then the floor sheet, and stays on `/stanovi`.
- Tapping the building opens the nearest unit.
- No horizontal overflow. `overscroll-behavior: none`. A pull-down on the stage neither reloads nor scrolls the page.
- Every visible control is at least 48×48 px, with text at least 15 px.
- The first-visit hint shows once.

**Remaining or known**
- **EnquireModal checkboxes:** the inputs are 20 px, but the whole label row is the ≥ 48 px target.
- **Pull-to-refresh** cannot be emulated in headless Chromium. Covered by `overscroll-behavior` and by the no-reload check; confirm on the phone.
- **WebKit / iOS Safari:** not run (host dependencies missing).
- **Physical Samsung:** not tested. See the hand-test checklist in the handover.
- **Desktop:** screenshots at 1440 and 1280 (viewer, unit panel, list, after a turn) match the live site. The one intended change is that the framing now blends during a turn instead of after it.
