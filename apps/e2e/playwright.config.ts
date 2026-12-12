import { defineConfig, devices } from "@playwright/test";
import {
  apiDir,
  apiPort,
  apiUrl,
  databaseUrl,
  webDir,
  webPort,
  webUrl,
} from "./support/e2e-env.ts";

const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: ci ? 1 : 0,
  forbidOnly: ci,
  reporter: ci ? [["github"], ["html", { open: "never" }]] : "list",
  globalSetup: "./global-setup.ts",
  use: {
    baseURL: webUrl,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node dist/server.js",
      cwd: apiDir,
      url: `${apiUrl}/health`,
      reuseExistingServer: !ci,
      timeout: 120_000,
      env: {
        NODE_ENV: "development",
        PORT: String(apiPort),
        DATABASE_URL: databaseUrl,
        BETTER_AUTH_SECRET: "e2e-only-not-a-secret-0123456789abcdef",
        BETTER_AUTH_URL: webUrl,
        SMTP_URL: "",
        EMAIL_QUEUE_URL: "",
        EMAIL_FROM: "",
      },
    },
    {
      command: `npx --no-install vite --port ${webPort} --strictPort`,
      cwd: webDir,
      url: webUrl,
      reuseExistingServer: !ci,
      timeout: 120_000,
      env: { API_PROXY_TARGET: apiUrl },
    },
  ],
});
