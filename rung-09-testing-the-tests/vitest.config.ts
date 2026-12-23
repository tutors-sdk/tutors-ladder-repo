import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import coverageFloors from "./reports/coverage-floors.json" with { type: "json" };

// No SvelteKit config file to point the plugin at: Kit 3 moved configuration into the
// `sveltekit(...)` Vite plugin's options (see the reader's vite.config.ts), and the
// component project only compiles components — it never runs the router.

/**
 * Two projects, because rung 4 has two kinds of test for the first time.
 *
 * `node` is everything rungs 1 to 3 had: a real file system, no DOM, fast. `component`
 * renders Svelte in happy-dom, which needs the Svelte compiler and a browser-shaped global
 * environment and is therefore a different world.
 *
 * Keeping them apart is not tidiness. A DOM leaking into a generator test makes the generator
 * testable in a way production is not, and the day something passes in happy-dom and fails in
 * Node you want to know which project you were in.
 *
 * Note where `tests/bdd/steps/home.steps.ts` and `navigation.steps.ts` go. The requirements
 * all live together in `tests/bdd/features/`, because a requirement is a statement about the
 * product and not about a test runner — but the steps proving the reader's requirements need a DOM, so
 * they run in the `component` project. The split is by what a test *needs*, never by what
 * it is *about*.
 */
export const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * `$app/*` only exists inside a SvelteKit build; see tests/support/sveltekit-app.ts. Each name is
 * matched exactly: Vite's string aliases also match a prefix, which would send `$app/env/public` to
 * the stand-in for `$app/env`.
 */
export const appModules = [
  { find: /^\$app\/env$/, replacement: here("tests/support/sveltekit-app.ts") },
  { find: /^\$app\/env\/public$/, replacement: here("tests/support/app-env-public.ts") },
  { find: /^\$app\/env\/private$/, replacement: here("tests/support/app-env-private.ts") },
  { find: /^\$app\/navigation$/, replacement: here("tests/support/sveltekit-app.ts") },
  { find: /^\$app\/state$/, replacement: here("tests/support/sveltekit-app.ts") }
];

export default defineConfig({
  test: {
    /**
     * From Node 25 a browser-style `localStorage` is built in, and without `--localstorage-file` it is
     * undefined. It shadows happy-dom's, so in the `component` project `localStorage` is undefined and
     * every test that stores a preference fails. The test workers start without Node's, on every Node
     * from 24 (where the flag is accepted and changes nothing). Vitest takes `execArgv` only here, not
     * per project; the `node` project never touches `localStorage`.
     */
    poolOptions: { forks: { execArgv: ["--no-experimental-webstorage"] } },
    /**
     * Rung 9: coverage floors. `pnpm test:coverage` measures every source file, not only the ones a
     * test happens to import, so an untested module counts as 0% rather than being invisible. The
     * floors are in reports/coverage-floors.json; vitest fails a run below one, and
     * `pnpm check:coverage-floors` fails once coverage rises two points above one, so a floor is raised
     * in the change that earns it and never lowered (`pnpm check:ratchets`).
     */
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      reportsDirectory: "./coverage",
      include: ["src/**/*.{ts,svelte}"],
      exclude: ["**/node_modules/**", "**/.svelte-kit/**", "**/build/**", "**/*.d.ts", "src/apps/*/static/**"],
      // A JSON import's type is too exact for vitest's: the floors are numbers, by metric and by glob.
      thresholds: { ...coverageFloors.global, ...(coverageFloors.packages as Record<string, Record<string, number>>) }
    },
    projects: [
      {
        test: {
          name: "node",
          // Rung 9 adds the suites that test the tests (suite-health), prove src/ is rung 8's (conformance),
          // compare the generator's output for a corpus course (generator) and unit-test the bundle budget
          // (performance). Fixtures hold deliberate violations and are never run. The property tests in
          // tests/fuzz run in pnpm check:deep, under vitest.config.fuzz.ts.
          include: ["tests/{unit,bdd,contract,architecture,security,suite-health,conformance,generator,performance}/**/*.{test,steps}.ts"],
          exclude: ["tests/**/fixtures/**", "tests/architecture/packages.test.ts", "tests/bdd/steps/home.steps.ts", "tests/bdd/steps/navigation.steps.ts", "tests/bdd/steps/preferences.steps.ts", "tests/bdd/steps/finding.steps.ts", "tests/bdd/steps/locks.steps.ts", "tests/bdd/steps/presence.steps.ts", "tests/bdd/steps/dynamic.steps.ts", "tests/bdd/steps/developer/upgrade.steps.ts"],
          environment: "node",
          // Rung 9: `pnpm check` measures coverage, which slows every test; five seconds became too few,
          // and on a busy machine the dependency-cruiser run in apps.steps.ts needed more than thirty.
          testTimeout: 120_000
        },
        // Rung 7: the server's code reads its configuration from `$app/env/public` and `$app/env/private`;
        // the stand-ins let a test set it. Svelte compiles the shared state (`@tutors/runes`, `@tutors/rbac`)
        // that the server's tests reach, as it would for the server: no DOM, no components drawn.
        plugins: [svelte({ hot: false })],
        resolve: { alias: appModules }
      },
      {
        test: {
          // Rung 9: the package boundaries and the API-surface report, on their own. The report builds a
          // TypeScript program per package, synchronously, for minutes under V8's coverage, long enough
          // for the worker to miss vitest's own messages ("Timeout calling onTaskUpdate"). It reads no
          // product code, so `pnpm check` runs it after the coverage run, without coverage.
          name: "packages",
          include: ["tests/architecture/packages.test.ts"],
          environment: "node"
        }
      },
      {
        plugins: [svelte({ hot: false })],
        // `$app/*` only exists inside a SvelteKit build; see tests/support/sveltekit-app.ts.
        resolve: {
          conditions: ["browser"],
          alias: appModules
        },
        test: {
          name: "component",
          include: ["tests/component/**/*.test.ts", "tests/bdd/steps/home.steps.ts", "tests/bdd/steps/navigation.steps.ts", "tests/bdd/steps/preferences.steps.ts", "tests/bdd/steps/finding.steps.ts", "tests/bdd/steps/locks.steps.ts", "tests/bdd/steps/presence.steps.ts", "tests/bdd/steps/dynamic.steps.ts", "tests/bdd/steps/developer/upgrade.steps.ts"],
          environment: "happy-dom",
          testTimeout: 30_000,
          // Course pages embed YouTube and Spotify players and link KaTeX's stylesheet from a CDN.
          // happy-dom would fetch them; a check must not need the network, so it loads none of it.
          environmentOptions: {
            happyDOM: { settings: { disableIframePageLoading: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true, handleDisabledFileLoadingAsSuccess: true } }
          },
          setupFiles: ["tests/component/setup.ts"]
        }
      }
    ]
  }
});
