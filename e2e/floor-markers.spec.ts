import { expect, test, type Page } from "@playwright/test";
import { buildingCentre, openViewer, setup } from "./helpers";

/**
 * Floor markers on the building (DESIGN.md › Mobile viewer / Stage behaviour): one per floor
 * with units on the side, centred on that floor's band, hidden while the building turns.
 * Runs on the mobile projects and on the 1440 desktop project.
 */

const SIDES = ["jug", "istok", "sever"] as const;

test.beforeEach(async ({ page }, info) => {
  await setup(page, (info.project.metadata?.fontScale as number | undefined) ?? 1);
});

/** Marker pill centre vs. the centre of the floor's band, measured from the hotspot rectangles. */
async function markerOffsets(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-floor-marker]")].map((b) => {
      const floor = b.dataset.floorMarker!;
      const pill = b.querySelector("[data-marker-pill]")!.getBoundingClientRect();
      const rects = [...document.querySelectorAll(`.aura-hotspot[data-floor="${floor}"]`)]
        .map((g) => g.getBoundingClientRect())
        .filter((r) => r.height > 0);
      const top = Math.min(...rects.map((r) => r.top));
      const bottom = Math.max(...rects.map((r) => r.bottom));
      const slot = b.getBoundingClientRect();
      return {
        floor,
        offset: pill.top + pill.height / 2 - (top + bottom) / 2,
        slot: { top: slot.top, bottom: slot.bottom, width: slot.width, left: slot.left, right: slot.right },
        unitsRight: Math.max(...rects.map((r) => r.right)),
      };
    }),
  );
}

const layerState = (page: Page) =>
  page.getByTestId("floor-markers").evaluate((el) => {
    const cs = getComputedStyle(el);
    return { opacity: Number(cs.opacity), visibility: cs.visibility };
  });

async function settled(page: Page, side: string) {
  await expect(page.getByTestId("stage")).toHaveAttribute("data-side", side, { timeout: 10_000 });
  await expect.poll(async () => (await layerState(page)).opacity, { timeout: 5_000 }).toBe(1);
  await page.waitForTimeout(400);
}

test("at every side the markers sit on the real floor bands, without overlap", async ({ page }, info) => {
  const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
  for (const side of SIDES) {
    await openViewer(page, side === "jug" ? "" : `?strana=${side}`);
    await settled(page, side);
    const markers = await markerOffsets(page);
    // One marker per floor that has units on this side (jug 8, istok 7, sever 7).
    expect(markers.length, `${side} marker count`).toBe({ jug: 8, istok: 7, sever: 7 }[side]);
    for (const m of markers) {
      expect(Math.abs(m.offset), `${side} floor ${m.floor} offset`).toBeLessThanOrEqual(4);
      expect(m.slot.width).toBeGreaterThanOrEqual(desktop ? 44 : 48);
      expect(m.slot.left, `${side} floor ${m.floor} right of the units`).toBeGreaterThanOrEqual(m.unitsRight - 1);
      expect(m.slot.right).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) + 0.5);
    }
    // Slots are stacked top floor first, touching, never overlapping.
    for (let i = 1; i < markers.length; i++) {
      expect(markers[i].slot.top, `${side} slots ${markers[i - 1].floor}/${markers[i].floor}`).toBeGreaterThanOrEqual(
        markers[i - 1].slot.bottom - 0.5,
      );
    }
    await page.screenshot({ path: info.outputPath(`markers-${side}.png`) });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("markers hide while the building turns and come back when it settles", async ({ page }) => {
  const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
  await openViewer(page);
  await settled(page, "jug");

  // A turn from the arrow: hidden mid-transition.
  await page.getByRole("button", { name: "Sledeća strana" }).click();
  await page.waitForTimeout(250);
  expect(await layerState(page)).toMatchObject({ visibility: "hidden" });
  await settled(page, "istok");
  expect(await layerState(page)).toMatchObject({ opacity: 1, visibility: "visible" });

  if (desktop) return;
  // A held swipe: hidden while the finger is down, back after the snap / commit.
  const cdp = await page.context().newCDPSession(page);
  const c = await buildingCentre(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...c, id: 0 }] });
  for (let k = 1; k <= 6; k++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: c.x - k * 8, y: c.y, id: 0 }] });
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(200);
  expect(await layerState(page)).toMatchObject({ visibility: "hidden" });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(async () => (await layerState(page)).opacity, { timeout: 5_000 }).toBe(1);
});

test("a marker opens its floor (sheet on phones, filtered list on desktop)", async ({ page }) => {
  const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
  await openViewer(page);
  await settled(page, "jug");
  const marker = page.locator('[data-floor-marker="3"]');
  await marker.click();
  await expect(page).toHaveURL(/nivo=3/);
  await expect(marker).toHaveAttribute("aria-pressed", "true");
  if (desktop) {
    const list = page.getByRole("region", { name: "Lista stanova" });
    await expect(list).toBeVisible();
    await expect(list.getByText("Prikazan sprat: 3. sprat")).toBeVisible();
    const codes = await list.locator("li").allInnerTexts();
    expect(codes.length).toBeGreaterThan(0);
    for (const row of codes) expect(row).toMatch(/A1-3\d\d/);
    await list.getByRole("button", { name: "Prikaži sve spratove" }).click();
    await expect(page).not.toHaveURL(/nivo=/);
  } else {
    await expect(page.getByRole("region", { name: "3. sprat" })).toBeVisible();
    // Markers stay on their floors above the sheet and can switch floors from there.
    await page.waitForTimeout(700);
    for (const m of await markerOffsets(page)) {
      const box = await page.locator(`[data-floor-marker="${m.floor}"]`).evaluate((el) => getComputedStyle(el).visibility);
      if (box !== "hidden") expect(Math.abs(m.offset)).toBeLessThanOrEqual(4);
    }
  }
});
