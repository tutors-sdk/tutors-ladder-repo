/**
 * Every property test runs from the same seed, so `pnpm test:fuzz` gives the same answer every time
 * it runs and a failure can be replayed. To explore further, change the seed or the number of runs:
 *
 *   FUZZ_SEED=1234 FUZZ_RUNS=2000 pnpm test:fuzz
 *
 * fast-check prints the seed and the path of a failing case; `fc.assert(..., { seed, path })`
 * replays it.
 */
import fc from "fast-check";

export const FUZZ_SEED = Number(process.env.FUZZ_SEED ?? 20261216);
export const FUZZ_RUNS = Number(process.env.FUZZ_RUNS ?? 200);

fc.configureGlobal({ seed: FUZZ_SEED, numRuns: FUZZ_RUNS });
