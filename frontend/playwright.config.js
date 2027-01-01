import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const targetBaseUrl = process.env.BASE_URL || "http://localhost:4173";
const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const useScopedBypass = Boolean(process.env.BASE_URL && bypassSecret);
const bypassStatePath = path.join(
  os.tmpdir(),
  "trailguard-vercel-bypass-state.json",
);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: useScopedBypass ? "./e2e/vercelBypassSetup.js" : undefined,
  use: {
    baseURL: targetBaseUrl,
    trace: "on-first-retry",
    ...(useScopedBypass ? { storageState: bypassStatePath } : {}),
  },
  projects: [
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "pnpm run preview --port 4173",
        port: 4173,
        reuseExistingServer: !process.env.CI,
        timeout: 60000,
      },
});
