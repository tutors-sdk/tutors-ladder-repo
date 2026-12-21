import { svelte } from "@sveltejs/vite-plugin-svelte";
import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { defineConfig } from "vitest/config";
import { appModules } from "./vitest.config.ts";

/**
 * The tests Stryker runs against each mutant (stryker.config.json, `pnpm test:mutation`).
 *
 * Only the suites that reach the mutated modules: Stryker runs every test once to learn which tests
 * cover which mutant, then only those against each mutant, so a suite that reaches none of them costs
 * the first run and nothing more, but it costs that. The projects are vitest.config.ts's, and the
 * seeded property tests take part (tests/fuzz/setup.ts sets the seed), as they do upstream. The lists
 * are literals so tools/scripts/checks/suite-health.ts can read them.
 *
 * Stryker runs the suite in a copy of the rung (a sandbox) holding the mutated sources, with
 * node_modules linked back to the original. pnpm's workspace links in there lead to the original
 * src/, so a test that imports `@tutors/realtime` by name would load the unmutated file. On rung 9's
 * first run, 54 of the Realtime gateway's mutants "survived" having run no test at all. Upstream met
 * the same thing ("every gen mutant reads as NoCoverage") and fixed it with aliases to the sources;
 * so does this, reading each workspace package's `exports`, so the aliases cannot fall out of date.
 * Outside a sandbox they resolve exactly as the links do.
 */
const root = import.meta.dirname;

/** `@tutors/rules/quiz`, `@tutors/ui-primitives/utils/*`: a pattern for one entry of a package's exports. */
function exportPattern(name: string, key: string): RegExp {
  const literal = (name + key.slice(1)).split("*").map((part) => part.replace(/[.+?^${}()|[\]\\/]/g, (c) => `\\${c}`));
  return new RegExp(`^${literal.join("(.+)")}$`);
}

export const workspaceSources = globSync("src/**/package.json", { cwd: root })
  .filter((manifest) => !manifest.includes("node_modules"))
  .flatMap((manifest) => {
    const { name, exports = {} } = JSON.parse(readFileSync(join(root, manifest), "utf8")) as { name: string; exports?: Record<string, unknown> };
    const dir = join(root, dirname(manifest)).replaceAll("\\", "/");
    // Exact subpaths before patterns, and longer before shorter, so "./*" cannot swallow "./search/*".
    return Object.entries(exports)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string")
      .sort(([a], [b]) => Number(a.includes("*")) - Number(b.includes("*")) || b.length - a.length)
      .map(([key, target]) => ({ find: exportPattern(name, key), replacement: `${dir}/${target.slice(2).replace("*", "$1")}` }));
  });

const aliases = [...appModules, ...workspaceSources];

export default defineConfig({
  test: {
    // Without Node's own localStorage, as in vitest.config.ts: from Node 25 it shadows happy-dom's, and
    // dynamic.steps.ts in the component project reads it. Stryker runs this config on the threads pool by
    // default and sets only the worker count, so both pools are given the flag and it survives.
    poolOptions: {
      forks: { execArgv: ["--no-experimental-webstorage"] },
      threads: { execArgv: ["--no-experimental-webstorage"] }
    },
    projects: [
      {
        plugins: [svelte({ hot: false })],
        resolve: { alias: aliases },
        test: {
          name: "node",
          include: [
            "tests/bdd/steps/realtime.steps.ts",
            "tests/bdd/steps/access.steps.ts",
            "tests/bdd/steps/validate.steps.ts",
            "tests/security/routes.test.ts",
            "tests/unit/rules.test.ts",
            "tests/fuzz/quiz.fuzz.test.ts",
            "tests/fuzz/routes.fuzz.test.ts"
          ],
          environment: "node",
          setupFiles: ["tests/fuzz/setup.ts"],
          // Each mutant reruns the property tests that reach it; a quarter of the runs keeps that affordable.
          env: { FUZZ_RUNS: "50" },
          testTimeout: 60_000
        }
      },
      {
        plugins: [svelte({ hot: false })],
        resolve: { conditions: ["browser"], alias: aliases },
        test: {
          name: "component",
          include: ["tests/bdd/steps/dynamic.steps.ts"],
          environment: "happy-dom",
          testTimeout: 60_000,
          environmentOptions: {
            happyDOM: { settings: { disableIframePageLoading: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true, handleDisabledFileLoadingAsSuccess: true } }
          },
          setupFiles: ["tests/component/setup.ts"]
        }
      }
    ]
  }
});
