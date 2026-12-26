import { defineConfig } from "@playwright/test";

const PORT = 3071;

/**
 * Drives the production build the way a person would. Build first:
 *   npm run build && npm run e2e
 * There is no graphics chip on most test machines, so the app chooses the
 * still picture by itself. world.spec.ts asks for the 3D world explicitly.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 40_000,
  expect: { timeout: 6_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "en-GB",
    timezoneId: "Europe/London",
    serviceWorkers: "block",
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: "desktop", testMatch: /(unblock|access)\.spec/, use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: `npx next start -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: true, timeout: 30_000 },
});
