import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";
import { appModules } from "./vitest.config.ts";

/**
 * The property tests, run by `pnpm test:fuzz` inside `pnpm check:deep`.
 *
 * Lifted from the mono-repo's vitest.config.fuzz.ts. fast-check's property generation can crash
 * Vitest's default fork workers (upstream's issue #8), so the threads pool runs them, one file at a
 * time. Every run is seeded (tests/fuzz/setup.ts), so a run that passes passes again.
 *
 * The node project's resolution: the same `$app/*` stand-ins and the Svelte compiler for the shared
 * state the reader's server reaches, so a route can be driven as tests/security drives it.
 */
export default defineConfig({
  plugins: [svelte({ hot: false })],
  resolve: { alias: appModules },
  test: {
    include: ["tests/fuzz/**/*.fuzz.test.ts"],
    environment: "node",
    setupFiles: ["tests/fuzz/setup.ts"],
    pool: "threads",
    fileParallelism: false,
    testTimeout: 120_000
  }
});
