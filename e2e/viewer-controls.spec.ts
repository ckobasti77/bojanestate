import { expect, test, type Page } from "@playwright/test";
import { openViewer, setup } from "./helpers";

/**
 * Side pills + arrows (DESIGN.md › Mobile viewer): stepping never gets stuck (arrows wrap
 * Dvorište → Ulica with a crossfade, as before), the active pill is always fully visible in its
 * scroller, arrow targets are big enough, and the page never overflows sideways.
 */

const ORDER = ["jug", "istok", "sever"] as const;

test.beforeEach(async ({ page }, info) => {
  await setup(page, (info.project.metadata?.fontScale as number | undefined) ?? 1);
});

/** The checked pill's rect is inside its scroller's rect. */
const activePillVisible = (page: Page) =>
  page.evaluate(() => {
    const group = document.querySelector('[role="radiogroup"][aria-label="Strana zgrade"]');
    const pill = group?.querySelector('[role="radio"][aria-checked="true"]');
    if (!group || !pill) return { ok: false, why: "missing" };
    let scroller: HTMLElement | null = pill.parentElement;
    while (scroller && scroller !== group.parentElement && getComputedStyle(scroller).overflowX === "visible")
      scroller = scroller.parentElement;
    const s = (scroller ?? group).getBoundingClientRect();
    const p = pill.getBoundingClientRect();
    return { ok: p.left >= s.left - 1 && p.right <= s.right + 1, why: `${p.left}-${p.right} in ${s.left}-${s.right}` };
  });

async function step(page: Page, name: "Sledeća strana" | "Prethodna strana", expected: string) {
  await page.getByRole("button", { name }).click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-side", expected, { timeout: 8_000 });
  // The checked pill follows; give the scroller its smooth scroll.
  await expect(sides(page).getByRole("radio", { checked: true })).toHaveAttribute("aria-label", new RegExp(`^${label(expected)}`));
  await expect.poll(async () => (await activePillVisible(page)).ok, { timeout: 2_000 }).toBe(true);
}

const sides = (page: Page) => page.getByRole("radiogroup", { name: "Strana zgrade" });

const label = (side: string) => ({ jug: "Ulica", istok: "Bočna fasada", sever: "Dvorište" })[side]!;

test("ten steps forward and ten back never get stuck", async ({ page }) => {
  await openViewer(page);
  let i = 0;
  for (let k = 0; k < 10; k++) {
    i = (i + 1) % ORDER.length;
    await step(page, "Sledeća strana", ORDER[i]);
  }
  for (let k = 0; k < 10; k++) {
    i = (i - 1 + ORDER.length) % ORDER.length;
    await step(page, "Prethodna strana", ORDER[i]);
  }
  expect(ORDER[i]).toBe("jug");

  // Rapid presses queue to the latest target and still settle.
  for (let k = 0; k < 4; k++) await page.getByRole("button", { name: "Sledeća strana" }).click();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-side", ORDER[4 % 3], { timeout: 12_000 });
});

test("pills scroll, the active pill stays visible, targets are big enough", async ({ page }) => {
  const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
  await openViewer(page);
  for (const side of [...ORDER, "jug"] as const) {
    await sides(page).getByRole("radio", { name: new RegExp(`^${label(side)}`) }).click();
    await expect(page.getByTestId("stage")).toHaveAttribute("data-side", side, { timeout: 8_000 });
    await expect.poll(async () => (await activePillVisible(page)).ok, { timeout: 2_000 }).toBe(true);
  }
  const min = desktop ? 44 : 48;
  for (const name of ["Sledeća strana", "Prethodna strana"]) {
    const box = (await page.getByRole("button", { name }).boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(min - 0.5);
    expect(box.height).toBeGreaterThanOrEqual(min - 0.5);
  }
  for (const pill of await sides(page).getByRole("radio").all()) {
    // The label never wraps (nowrap on the pill or on its label span).
    const nowrap = await pill.evaluate((el) =>
      [el, ...el.querySelectorAll("*")].some((n) => getComputedStyle(n).whiteSpace === "nowrap"),
    );
    expect(nowrap).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
