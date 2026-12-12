# Design: Aura Voždovac — "Grafit i bakar"

The locked system for the redesign phase. Every Hallmark run reads this first. Change it on
purpose; the file is the rule.

**Scope:** the whole site — the apartment viewer (`/stanovi`, `/en/apartments`, app scope) and
the marketing pages (`/`, `/lokacija`, `/faze`, `/o-nama`, `/kontakt` and their `/en/...` twins,
page scope, see **Site** below). Shared components (EnquireModal, MobileDrawer, WhatsAppFloat)
have one skin; the old `tone="viewer"` prop is gone.

## System
- Genre: editorial (residential real estate), viewer built at **app scope** (a tool someone
  works in: no hero, no section rhythm, density is the design).
- Theme: custom — vibe: "evening gallery, warm graphite, copper light".
- Axes: dark paper / roman-serif display / warm accent · posture: restrained.
- Brand anchors kept: the white Aura logo and its copper gradient (`#E1AA8F → #F7D6C7 →
  #D79370`). The copper accent is taken from the logo.
- Signature: the building itself, full-bleed, with every unit visible and clickable at once.

## Tokens
Source of truth: the `--aura-*` block in `src/app/globals.css` (Tailwind utilities via
`@theme inline`, e.g. `bg-aura-paper`, `text-aura-ink`, `border-aura-line`, `font-aura-display`).

| Role | Token | Value | Contrast on paper |
| --- | --- | --- | --- |
| Paper (page, stage letterbox) | `--aura-paper` | `#1D1B18` · oklch(0.223 0.006 78) | — |
| Surface (panels, sheets) | `--aura-surface` | `#24211E` | — |
| Surface 2 (inputs, rows hover) | `--aura-surface-2` | `#2A2723` | — |
| Raised (chips, popovers) | `--aura-raised` | `#33302B` | — |
| Glass (panels over the render) | `--aura-glass` | paper @ 82% + 18px blur | — |
| Line / line strong | `--aura-line` / `--aura-line-strong` | ivory @ 12% / 24% | — |
| Ink (text) | `--aura-ink` | `#F3EEE6` · oklch(0.951 0.012 80) | 14.9:1 |
| Ink muted (secondary text) | `--aura-ink-muted` | `#ACA59A` | 7.0:1 |
| Ink faint (captions, disabled) | `--aura-ink-faint` | `#8A8378` | 4.6:1 |
| Accent copper (primary action, selection, focus) | `--aura-accent` | `#D4936F` · oklch(0.719 0.093 50) | 6.7:1 |
| Accent hover | `--aura-accent-hi` | `#E1AA8F` | 8.5:1 |
| Text on accent | `--aura-on-accent` | `#1D1B18` | 6.7:1 |
| Focus ring | `--aura-focus` | = accent, 2px, offset 2px, instant | — |
| Error | `--aura-danger` | `#E06C5A` | 5.3:1 |

### Room-count colours (hotspot fills, legend, list chips)
Categorical, fixed order, never cycled, **no greens** (the old viewer used five greens).
Validated with the dataviz validator on paper `#1D1B18`: lightness band, chroma floor,
CVD ΔE ≥ 7.6 adjacent (tritan worst), normal-vision ΔE ≥ 16, all ≥ 3:1 on paper.
Over the beige facade contrast is below 3:1, so identity is never colour alone: the legend is
always on screen and the tooltip names the room count.

| Rooms | Token | Value |
| --- | --- | --- |
| 1 soba | `--aura-room-1` | `#5B9BE6` blue |
| 2 sobe | `--aura-room-2` | `#CB8D24` ochre |
| 3 sobe | `--aura-room-3` | `#DB5F95` rose |
| 4 sobe | `--aura-room-4` | `#9878E8` violet |

Hotspot hover / selection is an **ivory** outline (`--aura-ink`, 2.5px, with a paper halo),
never copper, so it can't be mistaken for the ochre 2-room fill.

### Status (never colour alone)
Status is a **pattern + a word**, in neutral ink, so it never competes with room colours:

| Status | Word SR / EN | Hotspot | Swatch in legend / badges |
| --- | --- | --- | --- |
| available | Slobodan / Available | solid room-colour fill 55%, solid stroke | solid ivory square |
| reserved | Rezervisan / Reserved | room-colour diagonal stripes (45°), dashed stroke | ivory diagonal stripes |
| sold | Prodat / Sold | grey cross-hatch, 40% opacity, no room colour | grey cross-hatch |
| unavailable | Nije u prodaji / Not for sale | as sold | as sold |

Sold units stay visible and clickable, but de-emphasised. Filtered-out units drop to 15%.

## Type
- Display: **Cormorant Garamond 600** — unit number in the panel, side name, page title. Never on
  labels, buttons or data.
- UI / body / data: **Manrope 400 / 500 / 600**, `font-variant-numeric: tabular-nums` on every
  figure (m², price, floor).
- Both via `next/font/google` (subset latin + latin-ext for č ć đ š ž), exposed as
  `--font-aura-display` / `--font-aura-ui` on the viewer wrapper.
- App scale, ratio 1.2, base 16px: 13.3 · **16** · 19.2 · 23 · 27.6 · 33.2 · 39.8 px
  (`--aura-text-xs … --aura-text-3xl`). Body ≥ 16px. Labels one step smaller (13.3px),
  sentence case, untracked — no tracked capitals, no eyebrows, no middle-dot meta strings.

## Space, radius, layers
- Spacing: 4px base — 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64.
- Radius: controls 10px (`--aura-radius-control`), panels and sheets 16px
  (`--aura-radius-panel`), chips pill. One radius per nesting level.
- Controls 36–40px tall on desktop; on the mobile viewer every target is ≥ 48px (see below).
- Layers (viewer): stage 0 · hotspots 10 · stage chrome 20 · list / filters 30 · unit sheet 40 ·
  header 50. Site-wide: WhatsApp 40 · site header 50 · drawer scrim 60 / drawer 70 ·
  enquiry scrim 80 / sheet 90.

## Stage behaviour (viewer)
- The still / frame sequence and the hotspot SVG share one transformed box sized to the media,
  so polygons can never drift. Desktop: cover, but the side's `focus` box is never cropped
  (falls back to fit + blurred ambient of the same still). Panels open → the frame re-centres
  in the free area and keeps the selected unit visible (transform only).
- Narrow screens (< 1024px): see **Mobile viewer** below. One gesture, one meaning: a
  horizontal swipe always turns the building; the facade is never panned at default zoom.
- Side change: orbit frames when the segment is ≥ 85% decoded, else crossfade + parallax;
  wrapping an open orbit always crossfades. One step per wheel gesture; arrows / ←→ queue to
  the latest target. Hover cards are desktop-only; touch selects straight into the sheet.

## Mobile viewer (< 1024px; portrait and phone landscape)
For buyers aged 40–65 who are often not tech-savvy: obvious, forgiving, readable, one-handed.
Audit and evidence: `docs/research/auravozdovac/mobile-viewer-audit.md`.

- **Targets:** every control ≥ 48×48px with ≥ 8px between targets. Buttons carry words, not
  only icons (icon + text; icon-only is allowed only for the WhatsApp brand mark with a label).
- **Type (touch steps):** `text-aura-label` 15px (smallest meaningful text, captions),
  `text-aura-md` 16px body, `text-aura-body` 17px primary labels and rows,
  `text-aura-lead` 18px control labels that must read at a glance. Nothing important under
  15px; `ink-faint` never carries meaning (use `ink-muted`, 7:1). Layout survives 130–150% font
  scaling: no fixed heights around text; chrome reports its size (`useReportInset`) and the
  stage fits into what is left.
- **Gestures:** one gesture = one meaning.
  - Horizontal swipe on the stage = turn the building: the orbit frames follow the finger,
    commit past 30% or on a fling, otherwise snap back. Wrapping (Dvorište → Ulica) crossfades.
  - Each side is fitted to its own width (whole facade visible, no sideways pan) and the zoom
    is blended during the turn, so the wide street side zooms out and the narrow side zooms in.
  - Pinch or double-tap zooms (up to 3×). Only while zoomed does one finger pan; turning is
    off; "Vrati ceo prikaz" (text button) resets. Side buttons reset the zoom, then turn.
  - Tap = select the nearest unit (inside the polygon, else the closest within 28 CSS px; the
    floor that is open wins ties). Mouse keeps exact polygon clicks.
  - Every drag has a button alternative (WCAG 2.5.7): side pills and arrows, floor markers,
    list view.
- **Layout:** compact legend always visible at the top, two centred rows (1–4 sobe; Slobodan,
  Rezervisan, Prodat); floor markers on the building's right side (below); bottom: the side
  pill bar and a large Zgrada / Lista switch. The compass is desktop-only.
- **Side pills** (`viewer/SidePills.tsx`, desktop and mobile): [prev] [pills] [next]. Arrows
  pinned outside the scroller (48px on phones, 44px desktop) step exactly like ←/→ (wrapping
  Dvorište → Ulica crossfades). Pills are `nowrap`; when they do not fit, the row scrolls
  (scroll-snap, no scrollbar) and the active pill is scrolled into view by the bar itself
  (never `scrollIntoView`). Ivory indicator slides under the active pill (transform only).
- **Floor markers** (`viewer/FloorMarkers.tsx`, desktop and mobile): one marker per floor that
  has units on the current side, on the building's right, centred on that floor's band of the
  keyframe (`floorBands()` in `units.ts`, from the units' hotspot rectangles). They sit outside
  the transformed frame (labels never scale) and follow its live transform, so fits, panel
  shifts, pinch and pan keep them on their floors. Each hit area spans the midpoints to the
  floors above and below (floors can be closer than 48px on a phone: no overlap, no gaps,
  ≥ 48px wide). Labels: "P", "1"… on phones, "6. sprat" on desktop. Phones keep a 50px gutter
  right of the facade for them. They fade out the moment the building starts turning and back
  in (bottom floor first) once it settles; hotspots keep their own hide rule. Tap: phones open
  the floor sheet; desktop opens the list filtered to that floor ("Prikazan sprat: …",
  "Prikaži sve spratove") and dims the other floors on the building.
- **Sheets** (`viewer/MobileSheet.tsx`): bottom sheet with a drag handle that says what it
  does ("Prikaži više / manje") and a text "Zatvori"; peek about half the screen, full 92dvh;
  the system back gesture closes it (history entry); phone landscape docks it on the right.
  Floor sheet = big rows in the unit-row hierarchy (below). Unit sheet = the same hierarchy as
  its header, then four big facts (sprat, sobe, m², status), then "Pošalji upit" (primary),
  "Pozovi" and "WhatsApp", then the neighbours on the same floor.
- **Unit rows** (`viewer/UnitSummary.tsx`, everywhere a unit is summarised: floor sheet, list,
  unit panel / sheet header, hover card, admin): what matters first. Left: "4 sobe | 121,26 m²"
  (ink) over the unit code (ink-muted); right: "409.999 € + PDV" (ink; "Cena na upit" at 0;
  sold units show their price too) over the status pattern + word (ink-muted). Room swatch on
  the left. Muted lines stay ≥ 4.5:1 on every surface.
- **Surfaces:** solid `bg-aura-surface` instead of glass; no backdrop blur and no blurred
  ambient image on mobile (GPU cost on mid-range Android). Stage letterbox is plain paper.
- **Scroll:** stage `touch-action: none`; sheet content `pan-y` + `overscroll-behavior:
  contain`; `html:has(.aura-viewer)` has `overscroll-behavior: none` (no pull-to-refresh, no
  history swipe). `h-dvh`, `viewport-fit=cover` and safe-area insets on the viewer routes.
- **Media:** phones get 1080px-wide renders through the Next image optimizer, every second
  orbit frame, a 1080px canvas; the full 1920px still loads only above 1.6× zoom.
- **First visit:** one dismissible hint with an animated hand ("Prevucite levo-desno da
  okrenete zgradu"), remembered in localStorage; static under reduced motion.

## Motion (GSAP)
- Micro (hover, press, chip toggle): 150ms `power2.out`.
- Short (tooltip, popover, legend): 240ms `power3.out`.
- Panel / sheet: 420ms `power3.out` in, 280ms `power2.in` out.
- Side change: orbit frame playback ≈ 0.9–1.5s `power2.inOut` (duration scales with frame
  distance); crossfade fallback 700ms `power2.inOut` with ±4% parallax and scale 1.03 → 1.
- Only `transform` and `opacity` (and canvas redraws). Never `transition: all`, never width /
  height / top / left.
- `prefers-reduced-motion: reduce`: no orbit playback, no parallax — crossfade ≤ 150ms or an
  instant swap; sheets appear without travel.

## Controls
- Primary: copper fill, `--aura-on-accent` text, 10px radius, 40px — one per view ("Pošalji upit").
- Secondary: 1px `--aura-line-strong` outline, ink text, same radius and height.
- Chips (filters, legend): pill, `--aura-raised`, selected = ivory fill + paper text.
- Every control has hover, active, focus-visible (instant copper ring), disabled and
  selected states.

## Site (marketing pages)
The pages share the viewer's tokens, faces and controls; what follows is what page scope adds.

- **Genre / posture:** editorial, restrained. One idea per screen, set big; fullness comes from
  photography and scale, never from more words. Signature: the building in motion — the hero
  video on `/` and `/faze`, the full-bleed photograph on `/lokacija`.
- **Surfaces — graphite and the ivory band.** No new hues: the site alternates the graphite paper
  (`--aura-paper`, `--aura-surface`) with an **ivory band**: `class="aura-light"` on a section
  flips the same tokens (paper = `--aura-ivory` #F3EEE6, ink = `--aura-graphite` #1D1B18, muted /
  faint / lines / surfaces derived with `color-mix` from those two), so every `bg-aura-*` /
  `text-aura-*` utility inside follows. Raw values: `--aura-graphite`, `--aura-ivory` (never use
  them directly in a page; use the semantic tokens).
  - Hero and footer are always graphite. Never two ivory bands in a row; at most one ivory band
    per two graphite ones on a page.
  - On ivory, copper is **never text** (2.3:1): only the primary button fill (text stays
    `--aura-on-accent`) and hairline decorations (underline, a 1px rule). Focus ring on ivory is
    graphite (`--aura-focus` is remapped).
- **Type (page scale, 1.25 above the app scale):** `--text-aura-5xl` (section heads, ≈36→49px),
  `--text-aura-6xl` (≈40→61px), `--text-aura-7xl` (page H1, ≈44→76px), all fluid below md.
  Cormorant 600 for H1–H3 and big figures (tabular, `.num`), Manrope for everything else.
  Sentence case everywhere (the dictionary was converted); no tracked capitals, no eyebrows, no
  middle-dot meta. Body 16px min, lead 19.2px, measure ≤ 65ch.
  `cn()` knows the aura type scale (tailwind-merge config in `src/lib/utils.ts`), so recipes can
  be merged with overrides. Class recipes: `src/lib/aura/ui.ts` (`display`, `h2`, `h3`, `figure`, `lead`, `body`, `label`,
  `btnPrimary`, `btnSecondary`, `btnIcon`, `textLink`). Pages build from these.
- **Space:** container `aura-container` (1240px content, gutters 20 / 32 / 48px at base / md / lg;
  at 1920 the gutters grow, the measure does not). Section rhythm `aura-section`
  (padding-block 64 / 96 / 128px). One column gap per page: `gap-x-8 lg:gap-x-16`.
  Fixed header is 64px (72px at lg): media heroes run under it; text-first heroes add
  `pt-16 lg:pt-18` on top of their own spacing.
- **Images:** photographs are the material. Full-bleed: no radius. Inset photographs: no radius,
  no shadow, no hover zoom (imagery sits still); captions sit **under** the picture in `label`
  style, never on a gradient over it. Forms and panels: 16px radius; controls 10px.
  Hero video/photo may carry a graphite scrim (`bg-aura-scrim` or a gradient from
  `--aura-paper`) only where text sits on it.
- **Icons:** the SVGs in `public/sites/auravozdovac/icons` (some carry the old green) are drawn
  through `<AuraIcon src>` (CSS mask), so their colour is `currentColor`, copper by default.
  The mask reads alpha: icons must be SVG or transparent PNG. Three Faze PNGs
  (`ikonica-poslovni-prostor.png`, `IKONICA-OSTAVE.png`, `charger-icon.png`) are opaque
  copper-on-green, so `faze.tsx` keys them to copper with blend modes (graphite only) until they
  are re-exported as SVG.
- **Hero patterns:** media hero (video / photo full-bleed, H1 bottom-left over a scrim from
  `--aura-paper`; the video's pause control sits at `bottom-24 right-5`, clear of WhatsApp) on
  `/`, `/lokacija`, `/faze`; split hero (5/12 text, 7/12 photograph or form panel) on `/o-nama`
  and `/kontakt`. Text-first heroes put `pt-16 lg:pt-18` on the `PageIntro` wrapper and their own
  padding on the inner container.
- **Stats rows:** icon (optional), Cormorant figure (`figure`, `.num` = lining tabular), label
  under it; hairline dividers between columns on md+, between rows below; never boxed.
- **Nav:** fixed glass bar (`bg-aura-glass` + 18px blur + hairline): logo, five links
  (`aria-current` = ink + copper underline), SR / EN, one copper "Registrujte se". Below lg a
  menu button opens the drawer.
- **Footer:** graphite mast: the big logo, then Location / hours, Contact, Follow us; legal line
  under a hairline.
- **Motion (GSAP, `src/lib/aura/motion.ts`):**
  - One entrance per page: `<PageIntro>` around the hero; mark non-text parts `data-intro`
    (actions: 500ms `power3.out`, 60ms apart) and `data-intro-media` (photo/video: opacity +
    scale 1.06 → 1, 1.2s). The hero's copy belongs to the text reveal, not to `data-intro`.
  - Scroll reveals: `<Reveal>` (opacity + 16px rise, 450ms `power3.out`, once at 85% of the
    viewport); `<Reveal stagger>` animates its direct children 60ms apart. For images, cards,
    icons, buttons, fields and the gallery; never around pure copy (the text reveal owns it).
    No parallax, no counters on every number (`<Counter>` only on the stats rows).
  - Pre-hide happens only while `<html data-text-reveal="armed">` is set (inline script in
    `RootShell`, only when motion is allowed, 2.5s watchdog); server markup is complete, and
    reduced motion shows everything in place.
  - All timings live in `src/lib/aura/motion.ts` (`MOTION` for page/element reveals,
    `UI_MOTION` for things that open, close or move, `TEXT_REVEAL` for copy). GSAP and its
    plugins are registered once in `src/lib/aura/gsap.ts`; components use `useGSAP` with a scope.
  - Element reveals (images, cards, icons, buttons, fields, gallery): opacity + ≤16px rise,
    ≤0.45s, once. Overlays: drawer / sheets / enquiry modal 420ms in, 280ms out; tooltips,
    legend, pills 150–240ms. Rows that update live get at most a 150ms fade.

### Text reveal (`src/lib/aura/text-reveal.ts`, skill `.claude/skills/text-reveal`)
Every line of copy arrives word by word, in random order, lifted (blurred only with a fine
pointer and no Save-Data), ≤ ~0.6s per line. One controller, not a component per section:
`TextRevealGlobal` mounts once in `RootShell` and finds the copy itself.

- **Covered:** block copy (`h1`–`h6`, `p`, `li`, `dt`, `dd`, `blockquote`, `figcaption`),
  standalone `span`s, `[data-reveal=text]`, and control text that is a line of its own (`a`,
  `button`, `label`, `legend`, `summary`, `th`, `td`) with a quicker preset. Past 60 words, or
  inside a flex/grid line, an element fades as one block.
- **Hiding is CSS, revealing is JS, and both read the same selectors** (`TEXT_REVEAL` in
  `motion.ts`). `buildTextRevealCss()` is inlined by `RootShell`, so copy is hidden before first
  paint and the controller is guaranteed to own everything hidden. One `IntersectionObserver`
  (root shrunk 15% from the bottom) fires each element once; a scroll listener flushes what is
  left at the document end.
- **Move, never clone; restore on landing.** Words are made by moving the original text node into
  spans; the node is put back as soon as the words land, and a `characterData` observer restores
  early if React rewrites the text mid-reveal. React's handles stay valid and live text never
  reaches a detached node. SR/EN are separate root layouts (a switch is a full page load), so
  there is no translation walker to coordinate with.
- **Skipped, then replayed:** dialogs, `[role=dialog]`, `[aria-live]`, the headers
  (`data-site-header`: visible at first paint, never hidden behind hydration) and the viewer
  (`data-reveal="off"` on `.aura-viewer`) are not pre-hidden. What appears later replays the
  words with `useWordReplay` (layout effect, so it splits before paint): the drawer items on every
  open, sheets, the enquiry modal, panels, pills, legend. Live data (filtered rows, Convex lists)
  never replays; at most a 150ms fade.
- **Checking:** after scrolling a page end to end no visible text is at opacity 0,
  `[data-reveal-state=pending]` is empty and `.reveal-word` is zero (`e2e/text-reveal.spec.ts`).

## Exports
Tokens live in `src/app/globals.css` (`:root` block `--aura-*`, mapped in `@theme inline`).
