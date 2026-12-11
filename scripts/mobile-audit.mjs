#!/usr/bin/env node
/**
 * Mobile viewer audit: screenshots + measurements with real touch emulation.
 *
 *   node scripts/mobile-audit.mjs <baseUrl> <outDir> [--perf]
 *
 * For each viewport (Chromium, isMobile + hasTouch) it captures the viewer, a unit sheet,
 * the list, filters, the menu drawer and the enquiry modal, and writes report.json with
 * every visible control smaller than 48×48 px and every visible text run under 15 px.
 * Font scaling is emulated by setting the root font size (the aura tokens are rem-based).
 * --perf adds frame times while the building turns, with the CPU throttled 4×.
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const [, , baseUrl = "http://localhost:3100", outDir = "docs/design-references/mobile-audit/after", ...flags] =
  process.argv;
const perf = flags.includes("--perf");

const VIEWPORTS = [
  { id: "360x740", width: 360, height: 740 },
  { id: "390x844", width: 390, height: 844 },
  { id: "412x915", width: 412, height: 915 },
  { id: "844x390-landscape", width: 844, height: 390 },
];
const FONT_SCALES = [
  { id: "font100", scale: 1, viewports: ["360x740", "390x844", "412x915", "844x390-landscape"] },
  { id: "font130", scale: 1.3, viewports: ["360x740", "412x915"] },
];

fs.mkdirSync(outDir, { recursive: true });

/** Visible interactive elements under 48×48 and visible text under 15px. */
async function measure(page) {
  return page.evaluate(() => {
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return false;
      if (el.closest("[aria-hidden='true'], [inert]")) return false;
      return true;
    };
    const name = (el) =>
      (el.getAttribute("aria-label") || el.textContent || el.getAttribute("href") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 50);
    const small = [];
    for (const el of document.querySelectorAll("a[href], button, [role='button'], [role='radio'], input, select, textarea, summary")) {
      if (!visible(el)) continue;
      if (el.closest("svg") && el.tagName.toLowerCase() === "g") continue; // hotspots are measured separately
      const r = el.getBoundingClientRect();
      if (r.width < 47.5 || r.height < 47.5) small.push({ name: name(el), w: Math.round(r.width), h: Math.round(r.height) });
    }
    const tiny = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.trim();
      const el = n.parentElement;
      if (!t || !el || !visible(el)) continue;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 14.95) tiny.set(`${t.slice(0, 40)}`, Math.round(px * 10) / 10);
    }
    const hotspots = [...document.querySelectorAll(".aura-hotspot")]
      .filter((g) => visible(g))
      .map((g) => g.getBoundingClientRect())
      .map((r) => Math.round(Math.min(r.width, r.height)));
    hotspots.sort((a, b) => a - b);
    return {
      overflowX: document.documentElement.scrollWidth - innerWidth,
      smallTargets: small,
      smallText: [...tiny].map(([text, px]) => ({ text, px })),
      hotspotMinSide: hotspots.length ? { min: hotspots[0], median: hotspots[Math.floor(hotspots.length / 2)], count: hotspots.length } : null,
    };
  });
}

async function shot(page, file) {
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(outDir, file), type: "jpeg", quality: 62 });
}

async function clickByName(page, re) {
  let el = page.getByRole("button", { name: re }).filter({ visible: true }).first();
  if ((await el.count()) === 0) el = page.getByRole("radio", { name: re }).filter({ visible: true }).first();
  if ((await el.count()) === 0) return false;
  await el.tap().catch(() => el.click());
  return true;
}

const browser = await chromium.launch();
const report = {};
for (const fs_ of FONT_SCALES) {
  for (const vp of VIEWPORTS.filter((v) => fs_.viewports.includes(v.id))) {
    const key = `${vp.id}-${fs_.id}`;
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: "sr-RS",
      userAgent:
        "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    });
    if (fs_.scale !== 1) {
      await context.addInitScript((scale) => {
        const apply = () => document.documentElement.style.setProperty("font-size", `${scale * 100}%`, "important");
        if (document.documentElement) apply();
        document.addEventListener("DOMContentLoaded", apply);
      }, fs_.scale);
    }
    const page = await context.newPage();
    const r = (report[key] = {});

    await page.goto(`${baseUrl}/stanovi`, { waitUntil: "networkidle" });
    await shot(page, `${key}-1-viewer.jpg`);
    r.viewer = await measure(page);

    await page.goto(`${baseUrl}/stanovi?stan=A1-305`, { waitUntil: "networkidle" });
    await shot(page, `${key}-2-unit.jpg`);
    r.unit = await measure(page);

    if (fs_.scale === 1) {
      if (await clickByName(page, /Pošalji upit/)) {
        await shot(page, `${key}-6-enquiry.jpg`);
        r.enquiry = await measure(page);
      }
    }

    await page.goto(`${baseUrl}/stanovi?prikaz=lista`, { waitUntil: "networkidle" });
    await shot(page, `${key}-3-list.jpg`);
    r.list = await measure(page);

    if (fs_.scale === 1) {
      if (await clickByName(page, /^(Filteri|Više filtera)/)) {
        await shot(page, `${key}-4-filters.jpg`);
        r.filters = await measure(page);
      }
      await page.goto(`${baseUrl}/stanovi`, { waitUntil: "networkidle" });
      if (await clickByName(page, /Otvori meni/)) {
        await shot(page, `${key}-5-drawer.jpg`);
        r.drawer = await measure(page);
      }
    }

    if (perf && fs_.scale === 1 && !vp.id.includes("landscape")) {
      await page.goto(`${baseUrl}/stanovi`, { waitUntil: "networkidle" });
      await page.waitForTimeout(4000); // let neighbouring frames prefetch
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.evaluate(() => {
        window.__frames = [];
        let last = performance.now();
        const tick = (t) => {
          window.__frames.push(t - last);
          last = t;
          if (window.__frames.length < 240) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await clickByName(page, /^(Sledeća strana|Bočna fasada)/);
      await page.waitForTimeout(3000);
      const frames = await page.evaluate(() => window.__frames.slice(1));
      frames.sort((a, b) => a - b);
      const pct = (p) => Math.round(frames[Math.min(frames.length - 1, Math.floor(frames.length * p))] * 10) / 10;
      r.perfTurnCpu4x = { samples: frames.length, p50: pct(0.5), p95: pct(0.95), max: pct(1), over50ms: frames.filter((f) => f > 50).length };
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    }
    await context.close();
    console.log("done", key);
  }
}
await browser.close();
fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log("report:", path.join(outDir, "report.json"));
