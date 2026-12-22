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
 * With `TUTORS_E2E_ARTEFACT` set to an unpacked reader archive (a folder holding `build/` and
 * `package.json`), nothing is built: the anonymous server is that archive's `build/index.js`, started
 * as a host starts it, and the signed-in server is that archive's handler behind the stand-in GitHub.
 * The same tests run against what the release ships. `pnpm release:verify` sets it (docs/the-release.md).
 */
const artefact = process.env.TUTORS_E2E_ARTEFACT;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: process.env.CI ? "line" : "list",
  projects: [
    { name: "anonymous", testIgnore: "signed-in/**", use: { baseURL: "http://localhost:4173" } },
    { name: "signed-in", testMatch: "signed-in/**/*.spec.ts", use: { baseURL: "http://localhost:4174" } }
  ],
  webServer: artefact
    ? [
        {
          command: `node ${JSON.stringify(path.join(artefact, "build", "index.js"))}`,
          env: { HOST: "localhost", PORT: "4173", ORIGIN: "http://localhost:4173" },
          url: "http://localhost:4173",
          reuseExistingServer: false,
          timeout: 60_000
        },
        {
          command: `node tools/dev-signed-in.ts --built --build-dir ${JSON.stringify(path.join(artefact, "build"))} --port 4174`,
          url: "http://localhost:4174/actor",
          reuseExistingServer: false,
          timeout: 60_000
        }
      ]
    : [
        {
          command: "pnpm build:reader && pnpm preview --port 4173",
          url: "http://localhost:4173",
          reuseExistingServer: !process.env.CI,
          timeout: 180_000
        },
        {
          // Started after the first is up, so the build it serves is there.
          command: "node tools/dev-signed-in.ts --built --port 4174",
          url: "http://localhost:4174/actor",
          reuseExistingServer: !process.env.CI,
          timeout: 60_000
        }
      ]
});
