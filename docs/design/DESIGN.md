# Design: Aura Voždovac — "Grafit i bakar"

The locked system for the redesign phase. Every Hallmark run reads this first. Change it on
purpose; the file is the rule.

**Scope today:** the apartment viewer (`/stanovi`, `/en/apartments`) only. The rest of the
site still wears the cloned teal + copper look and moves onto this system in later sessions,
page by page. Shared components that appear inside the viewer (EnquireModal, MobileDrawer,
WhatsAppFloat) take a `tone="viewer"` prop until the site migrates; then the prop goes away.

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
- Controls 36–40px tall, 44px hit target on touch.
- Layers (viewer): stage 0 · hotspots 10 · stage chrome 20 · list / filters 30 · unit sheet 40 ·
  header 50 · drawer / modal keep their existing z-index.

## Stage behaviour (viewer)
- The still / frame sequence and the hotspot SVG share one transformed box sized to the media,
  so polygons can never drift. Desktop: cover, but the side's `focus` box is never cropped
  (falls back to fit + blurred ambient of the same still). Panels open → the frame re-centres
  in the free area and keeps the selected unit visible (transform only).
- Narrow screens: zoom so a typical unit is ≥ 44px tall (from the median hotspot height), drag
  pans along the facade, overscroll past the edge turns the building (orbit scrub).
- Side change: orbit frames when the segment is ≥ 85% decoded, else crossfade + parallax;
  wrapping an open orbit always crossfades. One step per wheel gesture; arrows / ←→ queue to
  the latest target. Hover cards are desktop-only; touch selects straight into the sheet.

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

## Exports
Tokens live in `src/app/globals.css` (`:root` block `--aura-*`, mapped in `@theme inline`).
