import { defineConfig } from "@playwright/test";

/**
 * Mobile viewer e2e (e2e/). Runs against a production build on :3100, or against
 * E2E_BASE_URL when set (e.g. a Vercel preview). Touch is real: isMobile + hasTouch,
 * gestures go through CDP Input.dispatchTouchEvent (Chromium).
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const mobile = { isMobile: true, hasTouch: true, deviceScaleFactor: 3, locale: "sr-RS" };

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure", browserName: "chromium" },
  projects: [
    { name: "360x740", use: { ...mobile, viewport: { width: 360, height: 740 } } },
    { name: "390x844", use: { ...mobile, viewport: { width: 390, height: 844 } } },
    { name: "412x915", use: { ...mobile, viewport: { width: 412, height: 915 } } },
    { name: "844x390-landscape", use: { ...mobile, viewport: { width: 844, height: 390 } } },
    {
      name: "360x740-font130",
      use: { ...mobile, viewport: { width: 360, height: 740 } },
      metadata: { fontScale: 1.3 },
    },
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
