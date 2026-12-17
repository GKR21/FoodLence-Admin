import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:5197";
export default defineConfig({
  testDir: "./tests",
  use: { baseURL, browserName: "chromium" },
  workers: 2,
  timeout: 45000,
  expect: { timeout: 10000 },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5197 --strictPort",
    env: { VITE_API_ORIGIN: "" },
    url: baseURL,
    reuseExistingServer: false,
  },
});
