import * as path from "node:path";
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
 *
 * With `TUTORS_E2E_ARTEFACT` set to an unpacked reader archive (a folder holding `build/` and
 * `package.json`) and `TUTORS_E2E_LIVE_ARTEFACT` to an unpacked Live archive, nothing is built: the
 * anonymous server is the reader archive's `build/index.js`, started as a host starts it, the
 * signed-in server is that archive's handler behind the stand-in GitHub, and Live is its archive's
 * `build/index.js`. The same tests run against what the release ships. `pnpm release:verify` sets
 * them (docs/the-release.md).
 */
const artefact = process.env.TUTORS_E2E_ARTEFACT;
const liveArtefact = process.env.TUTORS_E2E_LIVE_ARTEFACT;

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
    artefact
      ? {
          command: `node ${JSON.stringify(path.join(artefact, "build", "index.js"))}`,
          env: { HOST: "localhost", PORT: "4173", ORIGIN: "http://localhost:4173" },
          url: "http://localhost:4173",
          reuseExistingServer: false,
          timeout: 60_000
        }
      : {
          command: "pnpm build:reader && pnpm preview --port 4173",
          url: "http://localhost:4173",
          reuseExistingServer: !process.env.CI,
          timeout: 600_000
        },
    {
      // Started after the first is up, so the build it serves is there.
      command: artefact
        ? `node tools/dev-signed-in.ts --built --build-dir ${JSON.stringify(path.join(artefact, "build"))} --port 4174`
        : "node tools/dev-signed-in.ts --built --port 4174",
      url: "http://localhost:4174/actor",
      reuseExistingServer: !artefact && !process.env.CI,
      timeout: 60_000,
      // The reader's links to Tutors Live ("Live now") point at the one below.
      env: { PUBLIC_LIVE_ORIGIN: "http://localhost:4175", PUBLIC_READER_ORIGIN: "http://localhost:4174" }
    },
    {
      // Tutors Live, reading the persistence stub the signed-in reader writes to (port 4174 + 1000).
      command: liveArtefact
        ? `node ${JSON.stringify(path.join(liveArtefact, "build", "index.js"))}`
        : "pnpm build:live && pnpm --filter @tutors/live exec vite preview --port 4175 --strictPort",
      url: "http://localhost:4175/",
      reuseExistingServer: !liveArtefact && !process.env.CI,
      timeout: liveArtefact ? 60_000 : 600_000,
      env: {
        ...(liveArtefact ? { HOST: "localhost", PORT: "4175", ORIGIN: "http://localhost:4175" } : {}),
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
