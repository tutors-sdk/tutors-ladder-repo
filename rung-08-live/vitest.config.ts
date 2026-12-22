import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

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
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * `$app/*` only exists inside a SvelteKit build; see tests/support/sveltekit-app.ts. Each name is
 * matched exactly: Vite's string aliases also match a prefix, which would send `$app/env/public` to
 * the stand-in for `$app/env`.
 */
const appModules = [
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
    projects: [
      {
        test: {
          name: "node",
          include: ["tests/{unit,bdd,contract,architecture,security}/**/*.{test,steps}.ts"],
          exclude: ["tests/bdd/steps/home.steps.ts", "tests/bdd/steps/navigation.steps.ts", "tests/bdd/steps/preferences.steps.ts", "tests/bdd/steps/finding.steps.ts", "tests/bdd/steps/locks.steps.ts", "tests/bdd/steps/presence.steps.ts", "tests/bdd/steps/dynamic.steps.ts", "tests/bdd/steps/developer/upgrade.steps.ts"],
          environment: "node"
        },
        // Rung 7: the server's code reads its configuration from `$app/env/public` and `$app/env/private`;
        // the stand-ins let a test set it. Svelte compiles the shared state (`@tutors/runes`, `@tutors/rbac`)
        // that the server's tests reach, as it would for the server: no DOM, no components drawn.
        plugins: [svelte({ hot: false })],
        resolve: { alias: appModules }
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
