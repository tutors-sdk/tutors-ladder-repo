import { defineConfig } from "@playwright/test";

/**
 * The browser tests, against the build.
 *
 * Everything below this builds the site, starts it, drives a real browser and asserts on what
 * a person would see. It is the slowest and least precise kind of test here, and it is the
 * only one that would have caught a broken import map, a missing asset or a route the router
 * does not know about — the failures that live between the parts rather than inside one.
 *
 * `webServer` builds first, so the suite tests the thing that ships rather than the dev
 * server, which is a different program with different failure modes.
 *
 * Rung 7 runs the same build twice. `anonymous` is the reader as `pnpm dev` and an unconfigured
 * deployment run it, and every browser test of rung 6 runs against it unchanged. `signed-in` is the
 * reader with sign-in on (`node tools/dev-signed-in.ts --built`): the stand-in GitHub, the persistence
 * stub, and two accounts, `student` and `lecturer`.
 *
 * Rung 8 adds Tutors Live, built and served on its own port (4175), reading the same stub as the
 * signed-in reader; tests/e2e/signed-in/live.spec.ts drives the two side by side.
 *
 * Rung 9 adds `a11y` (tests/a11y): the accessibility baseline, against the anonymous build. The two
 * builds are given ten minutes rather than three, which a busy machine needed, and the sweep's pages
 * thirty seconds to draw: two dozen at once meet a cold server, and five seconds was a flake.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: process.env.CI ? "line" : "list",
  projects: [
    { name: "anonymous", testIgnore: "signed-in/**", use: { baseURL: "http://localhost:4173" } },
    // Rung 9: axe over one page of every kind, against reports/a11y-known-violations.txt.
    { name: "a11y", testDir: "tests/a11y", use: { baseURL: "http://localhost:4173" }, expect: { timeout: 30_000 } },
    { name: "signed-in", testMatch: "signed-in/**/*.spec.ts", testIgnore: "signed-in/live.spec.ts", use: { baseURL: "http://localhost:4174" } },
    // Rung 8. After the signed-in project, not beside it: both read and reset the one persistence stub, and
    // a student browsing in locks.spec.ts would move the "latest learning object" these journeys check.
    { name: "live", testMatch: "signed-in/live.spec.ts", dependencies: ["signed-in"], use: { baseURL: "http://localhost:4174" } }
  ],
  webServer: [
    {
      command: "pnpm build:reader && pnpm preview --port 4173",
      url: "http://localhost:4173",
      reuseExistingServer: !process.env.CI,
      timeout: 600_000
    },
    {
      // Started after the first is up, so the build it serves is there.
      command: "node tools/dev-signed-in.ts --built --port 4174",
      url: "http://localhost:4174/actor",
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      // The reader's links to Tutors Live ("Live now") point at the one below.
      env: { PUBLIC_LIVE_ORIGIN: "http://localhost:4175", PUBLIC_READER_ORIGIN: "http://localhost:4174" }
    },
    {
      // Tutors Live, reading the persistence stub the signed-in reader writes to (port 4174 + 1000).
      command: "pnpm build:live && pnpm --filter @tutors/live exec vite preview --port 4175 --strictPort",
      url: "http://localhost:4175/",
      reuseExistingServer: !process.env.CI,
      timeout: 600_000,
      env: {
        PUBLIC_ANON_MODE: "FALSE",
        PUBLIC_SUPABASE_URL: "http://localhost:5174",
        // Test-only: the stub checks no key.
        PUBLIC_SUPABASE_ANON_KEY: "stand-in-public-key-for-the-persistence-stub",
        PUBLIC_READER_ORIGIN: "http://localhost:4174",
        PUBLIC_LIVE_ORIGIN: "http://localhost:4175"
      }
    }
  ]
});
