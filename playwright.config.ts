import { defineConfig, devices } from "@playwright/test";

// Set E2E_BASE_URL to run the same suite against a deployed site.
const deployed = process.env.E2E_BASE_URL;
const PORT = 3111;

// Slower engines, on request. Safari drops the secure session cookie over plain http, so run it against a deployed site.
const extra = process.env.E2E_ALL_BROWSERS
  ? [
      { name: "firefox", use: { ...devices["Desktop Firefox"] } },
      { name: "safari", use: { ...devices["Desktop Safari"] } },
      { name: "iphone", use: { ...devices["iPhone 15"] } },
    ]
  : [];

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: deployed ?? `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    ...extra,
  ],
  webServer: deployed
    ? undefined
    : { command: `npm run start -- -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: false },
});
