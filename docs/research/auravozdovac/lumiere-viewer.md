# Lumiere viewer — discovery (Phase A)

Inspected 2026-12-11 in a browser (runtime + network), `/view-sr/7etfecp2vyOmpPuNDb8xUK`
and `/view/7etfecp2vyOmpPuNDb8xUK`. Nothing was bulk-downloaded.

## Data source

One JSON endpoint feeds everything:

```
GET https://lumiere.onreman.com/api/view/7etfecp2vyOmpPuNDb8xUK
→ { project: { buildingAreas[1], buildings[1], description, descriptionEng, logoUrl,
               primaryColor, secondaryColor, room1Color…room5Color, project3DImages[1],
               projectGallery[9], projectMappingImage, projectName, videoUrl, … } }
```

`/view-sr` and `/view` call the same endpoint. EN only swaps UI strings and uses
`descriptionEng`; per-unit room lists (`description`) and orientation text exist in Serbian only.

## How the building views are delivered

- **No video for the orbit.** `buildings[0].building3DImages` is a **121-frame WebP image
  sequence**, 1920×1080, on `https://images.lumiere.onreman.com/uploads/<hash>.webp`.
- It is an **open ~180° orbit, not a loop**: frame 0 = south / street front, ~20–40 = SE corner,
  63 = east end facade (wood slats, few windows), ~80–100 = NE corner, 118–120 = north / courtyard.
  Frames 0 and 120 are opposite views.
- At runtime all 121 frames are preloaded as `<img>` elements and painted onto **one
  full-viewport `<canvas>`**. Switching sides plays the in-between frames (about 1.5 s).
  Drag on the image scrubs/rotates and snaps to a side.
- Overview screen before entering: `projectMappingImage` (1935×1080 WebP) with the building
  outline polygon `buildingAreas[0].points` (21 points, px) and a label position; a sidebar with
  description, 9-photo gallery and `videoUrl` (= our own `/video/aura-srpski-desktop.mp4`).
  The user must click the building to reach the unit picker.

## Sides and hotspots

- `buildings[0].mappingImages` = 3 keyframes = **frames 0, 63, 118** of the sequence.
- Units per side: **38** (frame 0, south) / **8** (frame 63, east) / **32** (frame 118, north).
- Each unit is mapped on **exactly one side** (`mappedOnImageUrl`).
- `apartment.points` = 8 numbers = 4 corners of an **axis-aligned rectangle in 1920×1080 px**
  of its keyframe (all 78 are rectangles). Drawn on the canvas, not in the DOM — not focusable,
  no keyboard access.

## Unit data (78 records = 71 units, matching the marketing site's 71)

Lumiere stores a **corner unit once per side** it is visible from: 7 numbers appear twice with
identical data and a different polygon (A1-001, A1-102, A1-202, A1-302, A1-402, A1-502, A1-601,
south + east). The importer merges them into one unit with a polygon per side → **71 units**.
Two records look like data-entry slips: `A1-23` and `A1-24` (north side, floor 2, sold, price 0,
**all areas 0**, non-standard numbers). They are kept as found and shown with "—" for area.


| Field | Notes |
| --- | --- |
| `apartmentNumber` | `A1-001` … `A1-705`; one lamela, prefix `A1` |
| `floor` | 0–7 (0: 3 units, 1–5: 12 each, 6: 8, 7: 7) |
| `rooms` | 1: 7, 2: 39, 3: 25, 4: 7 |
| `apartmentArea` / `terraceArea` / `totalArea` | m², net / terrace / total (max 121.26) |
| `price` | EUR, shown "+ PDV"; 113,999–409,999; **9 units have 0** (price on request) |
| `status` | `Available` 32, `Reserved` 14, `Sold` 24, `Unavailable` 8 |
| `description` | room list, e.g. `Hodnik - 10,26m²\nKuhinja - 4,21m²…` (SR only) |
| `descriptionmore` | `Orijentacija: Jug\nPogled: Ulica - ka Auri II` |
| `imageUrl` | floor plan JPG 1200×1540 (5 units have none) |
| `pozicijaStana` | key plan (unit position on the floor) JPG 800×582 |
| `galleryImages` | shared renders (same 5 for most units) |
| `pdfurl` | 1 unit (`https://auravozdovac.rs/pdf/aura01.pdf`) |
| `florPlan3d` | present on 29 units |
| `parkingPrice` | always 0 → shown as "Cena na upit" |

Orientation per side: south and east units say "Jug", north units say "Sever".

Brand values in the API: primary `#ffffff`, secondary `#072d2c`; room colours
`#66dda1` / `#2c9972` / `#0b6d53` / `#023a37` / `#023a37` — five greens, and **room count is
the only thing the colour encodes**.

## Interactions it offers

- Toolbar: overview (back to project screen), list view, filters, previous / next side,
  building name.
- Filters panel: search by unit number, max price slider, max m² slider, max floor slider,
  rooms 1–4 chips, "Poništi sve filtere".
- **Hotspots are hidden until a room count is chosen** ("Izaberite broj soba za
  prikazivanje"); then matching units appear as green rectangles, shade = room count.
- Hover tooltip: unit number, status, m², floor, rooms.
- Click → full-screen panel: floor plan, building, rooms, unit no., floor, net / terrace /
  total m², price + PDV, parking "Cena na upit", CTAs "Kontaktirajte nas", "Kalkulator
  kredita", "Više informacija".
- List view: a modal over the building with plan cards; filters rooms Studio / 1–5, floor 0–7,
  search, min / max price, min / max m²; shows 29 units.
- Side switching: on-screen arrows and drag. **Arrow keys do nothing.** No wheel support.
- **No URL state** — a unit cannot be shared.

## Pain points to fix in the native rebuild

1. Hidden hotspots and an extra overview click before anything is clickable.
2. Colour-only encoding in five near-identical greens; status not visible on the facade.
3. No keyboard or screen-reader access to units; arrow keys ignored.
4. List view is a modal that hides the building; no link between list and image.
5. No shareable state.
