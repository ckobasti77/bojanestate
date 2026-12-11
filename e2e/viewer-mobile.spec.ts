import { expect, test, type CDPSession, type Page } from "@playwright/test";

/**
 * Mobile apartment viewer with real touch (DESIGN.md › Mobile viewer).
 * Gestures go through CDP Input.dispatchTouchEvent, so the page sees genuine touch →
 * pointer events (pointerType "touch"), exactly as on a phone. Chromium only.
 */

type Pt = { x: number; y: number };

async function setup(page: Page, fontScale: number) {
  await page.addInitScript((scale) => {
    // The one-time hint is covered by its own test; keep it out of the others.
    try {
      if (!location.search.includes("hint")) localStorage.setItem("aura-viewer-hint-v2", "1");
    } catch {
      /* storage blocked */
    }
    if (scale !== 1) {
      const apply = () => document.documentElement.style.setProperty("font-size", `${scale * 100}%`, "important");
      if (document.documentElement) apply();
      document.addEventListener("DOMContentLoaded", apply);
    }
  }, fontScale);
}

async function openViewer(page: Page, query = "") {
  await page.goto(`/stanovi${query}`);
  const frame = page.getByTestId("stage-frame");
  await expect(frame).toHaveClass(/opacity-100/, { timeout: 30_000 });
  // Let the layout settle (insets reported, fit tween done).
  await page.waitForTimeout(900);
}

async function readTransform(page: Page) {
  return page.getByTestId("stage-frame").evaluate((el) => {
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return { x: m.e, y: m.f, s: m.a };
  });
}

/** The frame's transform once it has stopped moving (tweens finished). */
async function transform(page: Page) {
  let prev = await readTransform(page);
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(150);
    const cur = await readTransform(page);
    if (Math.abs(cur.x - prev.x) < 0.25 && Math.abs(cur.y - prev.y) < 0.25 && Math.abs(cur.s - prev.s) < 0.0005) return cur;
    prev = cur;
  }
  return prev;
}

/** Centre of the building on screen (the frame box is the scaled render). */
async function buildingCentre(page: Page): Promise<Pt> {
  const stage = (await page.getByTestId("stage").boundingBox())!;
  const f = (await page.getByTestId("stage-frame").boundingBox())!;
  const x = Math.min(Math.max(f.x + f.width / 2, stage.x + 40), stage.x + stage.width - 80);
  const y = Math.min(Math.max(f.y + f.height * 0.45, stage.y + 40), stage.y + stage.height - 40);
  return { x, y };
}

async function touchStroke(cdp: CDPSession, from: Pt[], to: Pt[], steps = 14, holdMs = 0) {
  const at = (t: number) => from.map((p, i) => ({ x: p.x + (to[i].x - p.x) * t, y: p.y + (to[i].y - p.y) * t, id: i }));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
  for (let k = 1; k <= steps; k++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(k / steps) });
    await new Promise((r) => setTimeout(r, 16));
  }
  if (holdMs) await new Promise((r) => setTimeout(r, holdMs));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function tapTouch(cdp: CDPSession, p: Pt) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...p, id: 0 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test.beforeEach(async ({ page }, info) => {
  await setup(page, (info.project.metadata?.fontScale as number | undefined) ?? 1);
});

test("a horizontal swipe always turns the building, it never pans the facade", async ({ page }) => {
  await openViewer(page);
  const cdp = await page.context().newCDPSession(page);
  const stage = page.getByTestId("stage");
  await expect(stage).toHaveAttribute("data-side", "jug");
  await expect(stage).toHaveAttribute("data-zoomed", "false");
  await expect(stage).toHaveCSS("touch-action", "none");

  const before = await transform(page);
  const c = await buildingCentre(page);
  const box = (await stage.boundingBox())!;

  // A short swipe (below the commit threshold), held still before release so it is no fling,
  // springs back: no sideways pan is left behind.
  await touchStroke(cdp, [c], [{ x: c.x - box.width * 0.1, y: c.y }], 10, 250);
  const after = await transform(page);
  expect(Math.abs(after.x - before.x)).toBeLessThan(1.5);
  expect(Math.abs(after.s - before.s)).toBeLessThan(0.002);
  await expect(stage).toHaveAttribute("data-side", "jug");

  // A real swipe to the left, across the building, turns to the next side; the URL follows.
  await touchStroke(cdp, [{ x: c.x + 60, y: c.y }], [{ x: c.x - 170, y: c.y }], 14);
  await expect(stage).toHaveAttribute("data-side", "istok", { timeout: 8_000 });
  await expect(page).toHaveURL(/strana=istok/);
  const narrow = await transform(page);
  // Dynamic zoom: the narrow side facade is shown larger than the wide street side.
  expect(narrow.s).toBeGreaterThan(before.s);
  await expect(stage).toHaveAttribute("data-zoomed", "false");

  // And back with a swipe to the right.
  const c2 = await buildingCentre(page);
  await touchStroke(cdp, [{ x: c2.x - 60, y: c2.y }], [{ x: c2.x + 170, y: c2.y }], 14);
  await expect(stage).toHaveAttribute("data-side", "jug", { timeout: 8_000 });
});

test("pinch and double tap zoom in, one finger pans while zoomed, the reset button returns", async ({ page }) => {
  await openViewer(page);
  const cdp = await page.context().newCDPSession(page);
  const stage = page.getByTestId("stage");
  const fit = await transform(page);
  const c = await buildingCentre(page);

  // Pinch out.
  await touchStroke(cdp, [{ x: c.x - 30, y: c.y }, { x: c.x + 30, y: c.y }], [{ x: c.x - 110, y: c.y }, { x: c.x + 110, y: c.y }], 12);
  await expect(stage).toHaveAttribute("data-zoomed", "true");
  const zoomed = await transform(page);
  expect(zoomed.s).toBeGreaterThan(fit.s * 1.5);

  // One finger now pans (the side does not change).
  await touchStroke(cdp, [c], [{ x: c.x + 70, y: c.y + 20 }], 10);
  await page.waitForTimeout(300);
  const panned = await transform(page);
  expect(Math.abs(panned.x - zoomed.x) + Math.abs(panned.y - zoomed.y)).toBeGreaterThan(10);
  await expect(stage).toHaveAttribute("data-side", "jug");
  await expect(page).not.toHaveURL(/strana=/);

  // "Vrati ceo prikaz" restores the whole facade.
  await page.getByRole("button", { name: "Vrati ceo prikaz" }).tap();
  await expect(stage).toHaveAttribute("data-zoomed", "false");
  await page.waitForTimeout(800);
  const back = await transform(page);
  expect(Math.abs(back.s - fit.s)).toBeLessThan(0.002);
  expect(Math.abs(back.x - fit.x)).toBeLessThan(1.5);

  // Double tap zooms in, double tap again zooms out.
  await tapTouch(cdp, c);
  await page.waitForTimeout(90);
  await tapTouch(cdp, c);
  await expect(stage).toHaveAttribute("data-zoomed", "true");
  await page.waitForTimeout(500);
  await tapTouch(cdp, c);
  await page.waitForTimeout(90);
  await tapTouch(cdp, c);
  await expect(stage).toHaveAttribute("data-zoomed", "false");
});

test("a floor, then an apartment, in two taps; the back gesture closes each sheet", async ({ page }) => {
  await openViewer(page);
  // Tap 1: the floor button.
  await page.getByRole("button", { name: /^3\. sprat/ }).tap();
  const floorSheet = page.getByRole("region", { name: "3. sprat" });
  await expect(floorSheet).toBeVisible();
  await expect(page).toHaveURL(/nivo=3/);
  // Tap 2: the first apartment row.
  const row = floorSheet.getByRole("button", { name: /^A1-3/ }).first();
  const id = ((await row.getAttribute("aria-label")) ?? "").split(",")[0];
  await row.tap();
  const unitSheet = page.getByRole("region", { name: `Stan ${id}` });
  await expect(unitSheet).toBeVisible();
  await expect(unitSheet.getByRole("heading", { name: id })).toBeVisible();
  await expect(unitSheet.getByRole("button", { name: "Pošalji upit" })).toBeVisible();
  await expect(unitSheet.getByRole("link", { name: /Pozovi/ })).toHaveAttribute("href", /^tel:\+381/);
  await expect(unitSheet.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", /wa\.me\/381612030600\?text=/);

  // Back (Android/iOS back gesture = history.back): the unit sheet closes, the floor sheet returns.
  await page.evaluate(() => history.back());
  await expect(unitSheet).toBeHidden();
  await expect(floorSheet).toBeVisible();
  await expect(page).toHaveURL(/\/stanovi\?nivo=3$/);
  // Back again: the floor sheet closes and we are still on the viewer.
  await page.evaluate(() => history.back());
  await expect(floorSheet).toBeHidden();
  await expect(page).toHaveURL(/\/stanovi$/);
  await expect(page.getByTestId("stage")).toBeVisible();
});

test("tapping the building opens the nearest apartment", async ({ page }) => {
  await openViewer(page);
  const cdp = await page.context().newCDPSession(page);
  await tapTouch(cdp, await buildingCentre(page));
  await expect(page).toHaveURL(/stan=A1-/, { timeout: 3_000 });
  await expect(page.getByRole("region", { name: /^Stan A1-/ })).toBeVisible();
});

test("no horizontal page overflow and no pull-to-refresh on the stage", async ({ page }) => {
  await openViewer(page);
  const cdp = await page.context().newCDPSession(page);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);

  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY)).toBe("none");
  await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 1));
  const box = (await page.getByTestId("stage").boundingBox())!;
  // Pull down from the top of the stage: nothing reloads, nothing scrolls, the side stays.
  await touchStroke(cdp, [{ x: box.x + box.width / 2, y: box.y + 20 }], [{ x: box.x + box.width / 2, y: box.y + box.height * 0.8 }], 16);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByTestId("stage")).toHaveAttribute("data-side", "jug");

  await openViewer(page, "?stan=A1-305");
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto("/stanovi?prikaz=lista");
  await expect(page.getByRole("heading", { name: /Lista stanova/ })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test("controls are at least 48×48 px and their text at least 15 px", async ({ page }) => {
  const audit = () =>
    page.evaluate(() => {
      const bad: string[] = [];
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return (
          r.width > 0 &&
          r.height > 0 &&
          r.bottom > 0 &&
          r.top < innerHeight &&
          cs.visibility !== "hidden" &&
          !el.closest("[aria-hidden='true'], [inert], nextjs-portal")
        );
      };
      for (const el of document.querySelectorAll(".aura-viewer a[href], .aura-viewer button, .aura-viewer select, .aura-viewer [role='radio']")) {
        if (!visible(el)) continue;
        const r = el.getBoundingClientRect();
        const name = (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30);
        if (r.width < 47.5 || r.height < 47.5) bad.push(`target ${name} ${Math.round(r.width)}×${Math.round(r.height)}`);
        const px = parseFloat(getComputedStyle(el).fontSize);
        if ((el.textContent ?? "").trim() && px < 14.95) bad.push(`text ${name} ${px}px`);
      }
      return bad;
    });
  await openViewer(page);
  expect(await audit()).toEqual([]);
  await page.getByRole("button", { name: /^3\. sprat/ }).tap();
  await page.waitForTimeout(600);
  expect(await audit()).toEqual([]);
  await openViewer(page, "?stan=A1-305");
  expect(await audit()).toEqual([]);
  await page.goto("/stanovi?prikaz=lista");
  await page.waitForTimeout(600);
  expect(await audit()).toEqual([]);
});

test("the first-visit hint shows once and goes away with a swipe", async ({ page }) => {
  await page.goto("/stanovi?hint=1");
  await expect(page.getByTestId("stage-frame")).toHaveClass(/opacity-100/, { timeout: 30_000 });
  const hint = page.getByRole("status").filter({ hasText: "Prevucite levo-desno" });
  await expect(hint).toBeVisible();
  await page.getByRole("button", { name: "U redu" }).tap();
  await expect(hint).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("aura-viewer-hint-v2"))).toBe("1");
  await page.reload();
  await expect(page.getByTestId("stage-frame")).toHaveClass(/opacity-100/, { timeout: 30_000 });
  await expect(hint).toBeHidden();
});
