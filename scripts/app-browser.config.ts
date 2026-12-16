import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { browserUse } from "./browser-runtime.cjs";

const externalTarget = process.env.PLAYWRIGHT_APP_BASE_URL;
const port = process.env.PLAYWRIGHT_APP_PORT ?? "3018";
if (!/^\d{2,5}$/.test(port)) throw new Error(`PLAYWRIGHT_APP_PORT must be a TCP port number, got "${port}"`);
const baseURL = externalTarget ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: path.resolve("tests"),
  testMatch: "*.spec.ts",
  globalSetup: path.resolve("scripts/browser-runtime.cjs"),
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{
    name: "chromium",
    use: { ...devices["Desktop Chrome"], ...browserUse },
  }],
  webServer: externalTarget ? undefined : {
    command: `pnpm start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
