import { defineConfig } from "@playwright/test";

/**
 * Viewer and site e2e (e2e/): mobile viewer gestures, floor markers, side pills, the site-wide
 * text reveal (SR + EN, phone + desktop) and a throttled mid-range Android pass. Runs against a
 * production build on :3100, or against E2E_BASE_URL when set (e.g. a Vercel preview). Touch is real: isMobile + hasTouch,
 * gestures go through CDP Input.dispatchTouchEvent (Chromium).
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const mobile = { isMobile: true, hasTouch: true, deviceScaleFactor: 3, locale: "sr-RS" };
const desktop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "sr-RS" };
const VIEWER_SPECS = /(viewer-mobile|floor-markers|viewer-controls)\.spec\.ts/;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure", browserName: "chromium" },
  projects: [
    // Mobile viewer: touch gestures, floor markers, side pills.
    ...(
      [
        ["360x740", { width: 360, height: 740 }, 1],
        ["390x844", { width: 390, height: 844 }, 1],
        ["412x915", { width: 412, height: 915 }, 1],
        ["844x390-landscape", { width: 844, height: 390 }, 1],
        ["360x740-font130", { width: 360, height: 740 }, 1.3],
      ] as const
    ).map(([name, viewport, fontScale]) => ({
      name,
      testMatch: VIEWER_SPECS,
      use: { ...mobile, viewport },
      metadata: { fontScale },
    })),
    // Desktop viewer (markers filter the list, pills, arrows).
    { name: "1440", testMatch: /(floor-markers|viewer-controls)\.spec\.ts/, use: { ...desktop } },
    // Site-wide text reveal on every page, SR and EN, phone and desktop.
    { name: "reveal-360", testMatch: /text-reveal\.spec\.ts/, use: { ...mobile, viewport: { width: 360, height: 740 } } },
    { name: "reveal-1440", testMatch: /text-reveal\.spec\.ts/, use: { ...desktop } },
    // Mid-range Android: 412×915, CPU ×4 (set per test through CDP).
    { name: "android-mid", testMatch: /perf\.spec\.ts/, use: { ...mobile, deviceScaleFactor: 2.625, viewport: { width: 412, height: 915 } } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run build && npx next start -p 3100",
        url: "http://localhost:3100/stanovi",
        reuseExistingServer: true,
        timeout: 300_000,
      },
});
