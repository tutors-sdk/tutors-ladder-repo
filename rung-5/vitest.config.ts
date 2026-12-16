import { svelte } from "@sveltejs/vite-plugin-svelte";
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
 * Note where `tests/bdd/steps/home.steps.ts` goes. The requirements all live together in
 * `tests/bdd/features/`, because a requirement is a statement about the product and not
 * about a test runner — but the steps proving the home page's requirements need a DOM, so
 * they run in the `component` project. The split is by what a test *needs*, never by what
 * it is *about*.
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["tests/{unit,bdd,contract,architecture}/**/*.{test,steps}.ts"],
          exclude: ["tests/bdd/steps/home.steps.ts"],
          environment: "node"
        }
      },
      {
        plugins: [svelte({ hot: false })],
        resolve: { conditions: ["browser"] },
        test: {
          name: "component",
          include: ["tests/component/**/*.test.ts", "tests/bdd/steps/home.steps.ts"],
          environment: "happy-dom",
          setupFiles: ["tests/component/setup.ts"]
        }
      }
    ]
  }
});
