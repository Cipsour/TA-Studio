import fs from "node:fs";
import { defineConfig } from "@playwright/test";

const SYSTEM_CHROME = "/usr/bin/google-chrome";
const executablePath =
  process.env.PLAYWRIGHT_CHROME_PATH ||
  (fs.existsSync(SYSTEM_CHROME) ? SYSTEM_CHROME : undefined);

const PORT = Number(process.env.E2E_PORT || 3109);
const baseURL = process.env.E2E_BASE_URL || `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    viewport: { width: 360, height: 740 },
    trace: "retain-on-failure",
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  ...(process.env.E2E_BASE_URL
    ? {}
    : {
        webServer: {
          command: "node scripts/start-render.mjs",
          url: `${baseURL}/api/v1/health`,
          reuseExistingServer: false,
          timeout: 30_000,
          env: {
            ...process.env,
            NODE_ENV: "test",
            PORT: String(PORT),
            PUBLIC_BASE_URL: baseURL,
            EMAIL_PROVIDER: "console",
            VIETQR_BANK_BIN: "970436",
            VIETQR_ACCOUNT_NO: "0123456789",
            VIETQR_ACCOUNT_NAME: "TA STUDIO TEST",
            ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@tastudio.test",
            ADMIN_INITIAL_PASSWORD:
              process.env.ADMIN_INITIAL_PASSWORD || "TestAdmin2026!",
            SESSION_SECRET:
              process.env.SESSION_SECRET ||
              "e2e-test-session-secret-minimum-32-chars",
          },
        },
      }),
});
