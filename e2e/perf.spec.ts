import { expect, test } from "@playwright/test";
import { buildingCentre, openViewer, setup } from "./helpers";

/**
 * Mid-range Android emulation (412×915, CPU ×4 through CDP): the motion layer must not make the
 * site janky. Long tasks during a scroll of the home page and frame gaps during a swipe on the
 * viewer are recorded and attached; the test fails only on a long task > 200ms or a swipe frame
 * gap > 100ms.
 */

test.beforeEach(async ({ page }) => {
  await setup(page, 1);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
});

test("scrolling the home page stays responsive", async ({ page }, info) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(1500);
  const tasks = await page.evaluate(async () => {
    const found: number[] = [];
    const po = new PerformanceObserver((l) => l.getEntries().forEach((e) => found.push(Math.round(e.duration))));
    po.observe({ type: "longtask" });
    for (let y = 0; y <= document.documentElement.scrollHeight; y += 300) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 160));
    }
    await new Promise((r) => setTimeout(r, 800));
    po.disconnect();
    return found;
  });
  await info.attach("long-tasks-scroll.json", { body: JSON.stringify(tasks), contentType: "application/json" });
  console.log(`[perf] scroll long tasks (ms): ${JSON.stringify(tasks)}`);
  expect(Math.max(0, ...tasks)).toBeLessThanOrEqual(200);
});

test("a swipe on the building keeps the frames flowing", async ({ page }, info) => {
  await openViewer(page);
  await page.waitForTimeout(1500);
  const c = await buildingCentre(page);
  await page.evaluate(() => {
    const w = window as unknown as { __gaps: number[]; __run: boolean };
    w.__gaps = [];
    w.__run = true;
    let last = performance.now();
    const tick = (t: number) => {
      w.__gaps.push(t - last);
      last = t;
      if (w.__run) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...c, id: 0 }] });
  for (let k = 1; k <= 20; k++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: c.x - k * 9, y: c.y, id: 0 }] });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByTestId("stage")).toHaveAttribute("data-side", "istok", { timeout: 10_000 });
  const gaps = await page.evaluate(() => {
    const w = window as unknown as { __gaps: number[]; __run: boolean };
    w.__run = false;
    return w.__gaps.slice(2).map(Math.round);
  });
  const sorted = [...gaps].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  console.log(`[perf] swipe frame gaps: p95 ${p95}ms, max ${sorted.at(-1)}ms, frames ${gaps.length}`);
  await info.attach("swipe-frame-gaps.json", { body: JSON.stringify({ p95, max: sorted.at(-1), gaps }), contentType: "application/json" });
  expect(sorted.at(-1) ?? 0).toBeLessThanOrEqual(100);
});
