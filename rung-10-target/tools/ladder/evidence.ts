/**
 * The evidence a release of the rung carries: what its checks measured, each number beside the floor
 * or budget it was held to and the file it was read from, as on rung 9.
 *
 * It is gathered, not measured again. The coverage is from the report `pnpm check` writes, the mutation
 * scores from the one `pnpm check:deep` writes, and the bundle sizes from the build that is being
 * packed. The floors, budgets and the code that compares them are the mono-repo's. There is no time and
 * no machine in the file, so the same reports give the same bytes.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { bundleBudgetFindings, measureClientBundle, type BudgetsFile } from "../scripts/checks/bundle-budget.ts";
import { coverageFloorFindings, measureScope, measureTotal, METRICS, type CoverageFloors, type CoverageSummary, type Measured } from "../scripts/checks/coverage-floors.ts";
import { moduleScores, mutationFloorFindings, type MutationFloors, type MutationReport } from "../scripts/checks/mutation-floors.ts";

export const COVERAGE_REPORT = "coverage/coverage-summary.json";
export const MUTATION_REPORT = "reports/mutation/mutation.json";
const COVERAGE_FLOORS = "tests/suite-health/coverage-floors.json";
const MUTATION_FLOORS = "tests/mutation/mutation-floors.json";
const BUNDLE_BUDGETS = "tests/performance/bundle-budgets.json";

const againstFloors = (measured: Measured, floors: Measured) =>
  Object.fromEntries(METRICS.map((metric) => [metric, { measured: Number(measured[metric].toFixed(2)), floor: floors[metric] }]));

/**
 * The reports that are missing. Throws for one a release cannot do without; with `withoutDeep` the
 * mutation report may be missing, and is returned to be named in the file.
 */
export function missingReports(root: string, withoutDeep: boolean): string[] {
  if (!existsSync(join(root, COVERAGE_REPORT))) throw new Error(`${COVERAGE_REPORT} is missing; run pnpm check first`);
  if (existsSync(join(root, MUTATION_REPORT))) return [];
  if (!withoutDeep) throw new Error(`${MUTATION_REPORT} is missing; run pnpm check:deep first, or pack --without-deep for a trial that is not a release`);
  return [MUTATION_REPORT];
}

/** The evidence for the reader whose client files are in `clientDir`, and every finding that refuses the pack. */
export function evidence(root: string, version: string, clientDir: string, withoutDeep = false) {
  const read = <T>(file: string): T => JSON.parse(readFileSync(join(root, file), "utf8")) as T;
  const missing = missingReports(root, withoutDeep);

  const summary = read<CoverageSummary>(COVERAGE_REPORT);
  const floors = read<CoverageFloors>(COVERAGE_FLOORS);
  const packages = Object.fromEntries(
    Object.entries(floors.packages).flatMap(([scope, scopeFloors]) => {
      const measured = measureScope(summary, scope.replace(/\/\*\*$/, ""), root);
      return measured ? [[scope, againstFloors(measured, scopeFloors)]] : [];
    })
  );
  const findings = coverageFloorFindings(summary, floors, root);

  let mutation = null;
  if (missing.length === 0) {
    const report = read<MutationReport>(MUTATION_REPORT);
    const mutationFloors = read<MutationFloors>(MUTATION_FLOORS);
    const scores = Object.entries(moduleScores(report, root)).sort(([a], [b]) => (a < b ? -1 : 1));
    mutation = {
      source: `${MUTATION_REPORT}, written by pnpm check:deep`,
      floors: MUTATION_FLOORS,
      modules: Object.fromEntries(scores.map(([file, measured]) => [file, { measured, floor: mutationFloors.files[file] ?? null }]))
    };
    findings.push(...mutationFloorFindings(report, mutationFloors, root));
  }

  const bundle = measureClientBundle(clientDir);
  const budget = read<BudgetsFile>(BUNDLE_BUDGETS).apps.reader;
  findings.push(...bundleBudgetFindings("reader", bundle, budget));

  const file = {
    schema: 1,
    version,
    complete: missing.length === 0,
    missing,
    coverage: { source: `${COVERAGE_REPORT}, written by pnpm check`, floors: COVERAGE_FLOORS, total: againstFloors(measureTotal(summary), floors.global), packages },
    mutation,
    bundle: {
      source: "the client files of the reader in this release, gzipped",
      budgets: BUNDLE_BUDGETS,
      jsGzipBytes: { measured: bundle.jsGzipBytes, budget: budget?.jsGzipBytes ?? null },
      cssGzipBytes: { measured: bundle.cssGzipBytes, budget: budget?.cssGzipBytes ?? null },
      largestJsChunkGzipBytes: { measured: bundle.largestJsChunk?.gzipBytes ?? 0, budget: budget?.largestJsChunkGzipBytes ?? null }
    }
  };
  return { text: `${JSON.stringify(file, null, 2)}\n`, findings };
}
