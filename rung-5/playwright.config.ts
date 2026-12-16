import { defineConfig } from "@playwright/test";

/**
 * The first end-to-end test on the ladder.
 *
 * Everything below this builds the site, starts it, drives a real browser and asserts on what
 * a person would see. It is the slowest and least precise kind of test here, and it is the
 * only one that would have caught a broken import map, a missing asset or a route the router
 * does not know about — the failures that live between the parts rather than inside one.
 *
 * `webServer` builds first, so the suite tests the thing that ships rather than the dev
 * server, which is a different program with different failure modes.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: process.env.CI ? "line" : "list",
  use: { baseURL: "http://localhost:4173" },
  webServer: {
    command: "pnpm build:reader && pnpm preview --port 4173",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000
  }
});
