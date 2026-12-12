import { expect, test, type Page } from "@playwright/test";

/**
 * The site-wide word-by-word text reveal (.claude/skills/text-reveal/SKILL.md) on every page,
 * SR and EN: after scrolling end to end nothing visible is left at opacity 0, nothing is
 * pending, no word is left split, no layout shift, no hydration error. Reduced motion: no
 * hiding, no words. Runs on the 360×740 and 1440 projects.
 */

const PAGES = [
  "/",
  "/lokacija",
  "/faze",
  "/o-nama",
  "/kontakt",
  "/stanovi",
  "/admin/prijava",
  "/en",
  "/en/location",
  "/en/phases",
  "/en/about-us",
  "/en/contact",
  "/en/apartments",
];

/** Collect console errors and layout shifts from the first byte. */
async function instrument(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !/turnstile|challenges\.cloudflare|Failed to load resource/i.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    try {
      localStorage.setItem("aura-viewer-hint-v2", "1");
    } catch {
      /* storage blocked */
    }
    const w = window as unknown as { __cls: number; __maxWords: number };
    w.__cls = 0;
    w.__maxWords = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[])
        if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    // Highest number of split words ever seen at once (proves the reveal ran / did not run).
    const count = () => {
      w.__maxWords = Math.max(w.__maxWords, document.querySelectorAll(".reveal-word").length);
      requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
  });
  return errors;
}

async function scrollEndToEnd(page: Page) {
  await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (let y = 0; y <= document.documentElement.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await wait(120);
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForTimeout(1500);
}

/** The skill's own check, plus pending / split-word counts. */
const revealState = (page: Page, root = "body") =>
  page.evaluate((root) => ({
    hidden: [...document.querySelectorAll<HTMLElement>(`${root} *`)]
      .filter(
        (e) =>
          e.offsetParent &&
          e.textContent?.trim() &&
          getComputedStyle(e).opacity === "0" &&
          getComputedStyle(e).visibility !== "hidden" &&
          !e.closest("[inert], [aria-hidden='true']"),
      )
      .map((e) => `${e.tagName}: ${e.textContent!.trim().slice(0, 40)}`),
    pending: document.querySelectorAll("[data-reveal-state='pending']").length,
    words: document.querySelectorAll(".reveal-word").length,
    cls: (window as unknown as { __cls: number }).__cls,
    maxWords: (window as unknown as { __maxWords: number }).__maxWords,
    overflow: document.documentElement.scrollWidth - innerWidth,
  }), root);

for (const path of PAGES) {
  test(`text reveal settles on ${path}`, async ({ page }) => {
    const errors = await instrument(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await page.waitForTimeout(800);
    // Fixed chrome (the floating WhatsApp button) never scrolls into view: it must be visible
    // right away, not only after the page has been scrolled to its end.
    const fixedHidden = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("a[href], button")]
        .filter((e) => {
          for (let n: HTMLElement | null = e; n; n = n.parentElement)
            if (getComputedStyle(n).position === "fixed") return getComputedStyle(e).opacity === "0" && !e.closest("[inert], [aria-hidden='true']") && getComputedStyle(e).visibility !== "hidden";
          return false;
        })
        .map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim()),
    );
    expect(fixedHidden).toEqual([]);
    await scrollEndToEnd(page);
    const s = await revealState(page);
    expect(s.hidden).toEqual([]);
    expect(s.pending).toBe(0);
    expect(s.words).toBe(0);
    expect(s.overflow).toBeLessThanOrEqual(0);
    expect(s.cls).toBeLessThan(0.05);
    if (!path.includes("stanovi") && !path.includes("apartments")) expect(s.maxWords).toBeGreaterThan(0);
    expect(errors.filter((e) => /hydrat/i.test(e))).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("the language switch leaves no split words", async ({ page }) => {
  await instrument(page);
  await page.goto("/lokacija");
  await page.waitForTimeout(1200);
  const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
  if (!desktop) await page.getByRole("button", { name: /meni/i }).first().click();
  await page.getByRole("button", { name: "EN", exact: true }).first().click();
  await expect(page).toHaveURL(/\/en\/location/);
  await page.waitForTimeout(1500);
  await scrollEndToEnd(page);
  const s = await revealState(page);
  expect(s.words).toBe(0);
  expect(s.hidden).toEqual([]);
  const h1 = await page.locator("h1").first().evaluate((el) => ({ text: el.textContent, nodes: el.childNodes.length }));
  expect(h1.text?.trim().length).toBeGreaterThan(0);
  expect(await page.locator("h1 .reveal-word").count()).toBe(0);
});

test("the mobile menu replays its words on every open", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 1024, "the burger menu is below lg");
  await instrument(page);
  await page.goto("/");
  await page.waitForTimeout(1200);
  const menu = page.getByRole("button", { name: /meni/i }).first();
  for (let round = 0; round < 2; round++) {
    await page.evaluate(() => ((window as unknown as { __maxWords: number }).__maxWords = 0));
    await menu.click();
    await page.waitForTimeout(900);
    // Only the drawer: the page below the fold is legitimately still waiting for its reveal.
    const s = await revealState(page, "aside[aria-hidden='false']");
    expect(s.maxWords, `round ${round}: words replayed`).toBeGreaterThan(0);
    expect(s.words, `round ${round}: words restored`).toBe(0);
    expect(s.hidden).toEqual([]);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
  }
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const path of ["/", "/en/about-us", "/stanovi"]) {
    test(`nothing hides and nothing splits on ${path}`, async ({ page }) => {
      await instrument(page);
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.hasAttribute("data-text-reveal"))).toBe(false);
      await page.waitForTimeout(800);
      await scrollEndToEnd(page);
      const s = await revealState(page);
      expect(s.maxWords).toBe(0);
      expect(s.hidden).toEqual([]);
    });
  }

  test("a floor sheet opens without travel", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 1024, "bottom sheets are mobile");
    await instrument(page);
    await page.goto("/stanovi");
    await expect(page.getByTestId("stage-frame")).toHaveClass(/opacity-100/, { timeout: 30_000 });
    await page.locator('[data-floor-marker="3"]').click();
    const sheet = page.getByRole("region", { name: "3. sprat" });
    await expect(sheet).toBeVisible();
    const a = await sheet.boundingBox();
    await page.waitForTimeout(120);
    const b = await sheet.boundingBox();
    expect(Math.abs((a?.y ?? 0) - (b?.y ?? 0))).toBeLessThan(1);
    expect((await revealState(page)).maxWords).toBe(0);
  });
});
