import { expect, type CDPSession, type Page } from "@playwright/test";

/** Shared helpers for the viewer e2e specs (touch goes through CDP, Chromium only). */

export type Pt = { x: number; y: number };

export async function setup(page: Page, fontScale: number) {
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

export async function openViewer(page: Page, query = "") {
  await page.goto(`/stanovi${query}`);
  const frame = page.getByTestId("stage-frame");
  await expect(frame).toHaveClass(/opacity-100/, { timeout: 30_000 });
  // Let the layout settle (insets reported, fit tween done).
  await page.waitForTimeout(900);
}

export async function readTransform(page: Page) {
  return page.getByTestId("stage-frame").evaluate((el) => {
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return { x: m.e, y: m.f, s: m.a };
  });
}

/** The frame's transform once it has stopped moving (tweens finished). */
export async function transform(page: Page) {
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
export async function buildingCentre(page: Page): Promise<Pt> {
  const stage = (await page.getByTestId("stage").boundingBox())!;
  const f = (await page.getByTestId("stage-frame").boundingBox())!;
  const x = Math.min(Math.max(f.x + f.width / 2, stage.x + 40), stage.x + stage.width - 80);
  const y = Math.min(Math.max(f.y + f.height * 0.45, stage.y + 40), stage.y + stage.height - 40);
  return { x, y };
}

export async function touchStroke(cdp: CDPSession, from: Pt[], to: Pt[], steps = 14, holdMs = 0) {
  const at = (t: number) => from.map((p, i) => ({ x: p.x + (to[i].x - p.x) * t, y: p.y + (to[i].y - p.y) * t, id: i }));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
  for (let k = 1; k <= steps; k++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(k / steps) });
    await new Promise((r) => setTimeout(r, 16));
  }
  if (holdMs) await new Promise((r) => setTimeout(r, holdMs));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

export async function tapTouch(cdp: CDPSession, p: Pt) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...p, id: 0 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

