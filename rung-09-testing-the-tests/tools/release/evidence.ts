/**
 * The evidence a release carries: what rung 9's checks measured of the commit being released, each
 * number beside the floor or budget it was held to and the file it was read from.
 *
 *     release-artefacts/tutors-rung-09-evidence-1.0.0.json
 *
 * `release:pack` writes it after it has built the apps, and it is in SHA256SUMS with every other
 * artefact. It is gathered, not measured again: the coverage comes from the summary `pnpm check`
 * writes (coverage/coverage-summary.json), the mutation scores from the report `pnpm check:deep`
 * writes (reports/mutation/mutation.json), and the bundle sizes from the client half of the builds
 * this pack has just made, so they are the sizes of what is shipped. The EARS audit and suite
 * health are read from the rung as it stands, and the ratchet compares the floors with the last
 * release's record (floors.ts).
 *
 * The coverage summary and the mutation report must be there: a release without them has no
 * evidence, and packing refuses. `--without-deep` packs without the mutation report and marks the
 * file `"complete": false`, naming what is missing, for a trial on a machine that has not run
 * `check:deep`; it is never a release. A measure below its floor, or over its budget, refuses the
 * pack: the checks should have stopped it already, and evidence of a failure is not evidence.
 *
 * Same reports, same tree, same bytes: there is no time and no machine in the file.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { coverageFloorFindings, type CoverageFloors, type CoverageSummary, measureScope, measureTotal, METRICS } from "../scripts/checks/coverage-floors.ts";
import { auditFiles, BASELINE_FILE, evaluate, findFeatureFiles } from "../scripts/checks/ears-audit.ts";
import { BUDGETS_FILE, bundleBudgetFindings, clientDirFor, measureClientBundle, readBudgets } from "../scripts/checks/bundle-budget.ts";
import { moduleScores, type MutationFloors, mutationFloorFindings, type MutationReport } from "../scripts/checks/mutation-floors.ts";
import { KNOWN_FINDINGS, suiteHealth } from "../scripts/checks/suite-health.ts";
import { parseGherkin } from "../scripts/checks/lib/gherkin-rules.ts";
import { readBaseline } from "../scripts/checks/lib/repo.ts";
import { rungOf } from "./check.ts";
import { RELEASED } from "./contract.ts";
import { FLOORS_RECORD, floorProblems } from "./floors.ts";
import { APPS } from "./reader.ts";

export const COVERAGE_SUMMARY = "coverage/coverage-summary.json";
export const MUTATION_REPORT = "reports/mutation/mutation.json";
export const COVERAGE_FLOORS = "reports/coverage-floors.json";
export const MUTATION_FLOORS = "reports/mutation-floors.json";

/** The evidence file of a release: `tutors-rung-09-evidence-1.0.0.json`. */
export const evidenceName = (name: string, version: string) => `tutors-rung-${rungOf(name)}-evidence-${version}.json`;

const two = (value: number) => Number(value.toFixed(2));
const readJson = <T>(root: string, file: string): T => JSON.parse(fs.readFileSync(path.join(root, file), "utf8")) as T;
const there = (root: string, file: string) => fs.existsSync(path.join(root, file));

/** Each metric as measured beside its floor. */
function againstFloors(measured: Record<string, number>, floors: Record<string, number>) {
  return Object.fromEntries(METRICS.map((metric) => [metric, { measured: two(measured[metric]!), floor: floors[metric]! }]));
}

function coverageEvidence(root: string) {
  const summary = readJson<CoverageSummary>(root, COVERAGE_SUMMARY);
  const floors = readJson<CoverageFloors>(root, COVERAGE_FLOORS);
  const packages = Object.fromEntries(
    Object.entries(floors.packages).map(([scope, scopeFloors]) => {
      const measured = measureScope(summary, scope.replace(/\/\*\*$/, ""), root);
      return [scope, measured ? againstFloors(measured, scopeFloors) : null];
    })
  );
  return {
    source: `${COVERAGE_SUMMARY}, written by pnpm test:coverage in pnpm check`,
    floors: COVERAGE_FLOORS,
    total: againstFloors(measureTotal(summary), floors.global),
    packages,
    findings: coverageFloorFindings(summary, floors, root)
  };
}

function mutationEvidence(root: string) {
  const report = readJson<MutationReport>(root, MUTATION_REPORT);
  const floors = readJson<MutationFloors>(root, MUTATION_FLOORS);
  const scores = moduleScores(report, root);
  return {
    source: `${MUTATION_REPORT}, written by pnpm test:mutation in pnpm check:deep`,
    floors: MUTATION_FLOORS,
    files: Object.fromEntries(Object.keys(scores).sort().map((file) => [file, { measured: scores[file]!, floor: floors.files[file] ?? null }])),
    findings: mutationFloorFindings(report, floors, root)
  };
}

function bundleEvidence(root: string) {
  const budgets = readBudgets(root);
  const apps: Record<string, unknown> = {};
  const findings: string[] = [];
  for (const app of APPS) {
    const dir = clientDirFor(app, root);
    if (!fs.existsSync(dir)) {
      findings.push(`not-built: ${app}`);
      continue;
    }
    const measured = measureClientBundle(dir);
    const budget = budgets.apps[app];
    apps[app] = {
      jsGzipBytes: { measured: measured.jsGzipBytes, budget: budget?.jsGzipBytes ?? null },
      cssGzipBytes: { measured: measured.cssGzipBytes, budget: budget?.cssGzipBytes ?? null },
      largestJsChunkGzipBytes: { measured: measured.largestJsChunk?.gzipBytes ?? 0, budget: budget?.largestJsChunkGzipBytes ?? null }
    };
    findings.push(...bundleBudgetFindings(app, measured, budget));
  }
  return { source: "src/apps/<app>/.svelte-kit/output/client, the client half of the builds this pack shipped, gzipped at level 9", budgets: BUDGETS_FILE, apps, findings };
}

function earsEvidence(root: string) {
  const files = findFeatureFiles(root);
  const report = evaluate(auditFiles(files, root), readBaseline(path.join(root, BASELINE_FILE)));
  const rules = files.reduce((n, file) => n + parseGherkin(fs.readFileSync(file, "utf8")).rules.length, 0);
  return {
    source: "tools/scripts/checks/ears-audit.ts over tests/bdd/features",
    baseline: BASELINE_FILE,
    features: files.length,
    rules,
    baselined: report.baselined.length,
    findings: [...report.added.map((v) => `${v.file}:${v.line}: ${v.code}`), ...report.stale.map((line) => `stale: ${line}`)]
  };
}

function suiteHealthEvidence(root: string) {
  const { focused, result } = suiteHealth(root);
  return {
    source: "tools/scripts/checks/suite-health.ts over every test file and feature",
    baseline: KNOWN_FINDINGS,
    known: readBaseline(path.join(root, KNOWN_FINDINGS)).length,
    findings: [...focused, ...result.added.map((line) => `added: ${line}`), ...result.stale.map((line) => `stale: ${line}`)]
  };
}

function ratchetEvidence(root: string) {
  const recorded = there(root, path.join(RELEASED, FLOORS_RECORD));
  const version = recorded ? readJson<{ version: string }>(root, path.join(RELEASED, "release.json")).version : null;
  return {
    source: `the floors, budgets and known findings now, against ${path.posix.join(RELEASED.split(path.sep).join("/"), FLOORS_RECORD)}`,
    against: version,
    findings: floorProblems(root)
  };
}

/**
 * The reports the evidence is gathered from that are not there. Throws for one a release cannot do
 * without; with `withoutDeep`, check:deep's are returned instead, to be named in the file.
 */
export function missingReports(root: string, { withoutDeep = false } = {}): string[] {
  if (!there(root, COVERAGE_SUMMARY)) throw new Error(`${COVERAGE_SUMMARY} is missing; run pnpm check first`);
  if (there(root, MUTATION_REPORT)) return [];
  if (!withoutDeep) throw new Error(`${MUTATION_REPORT} is missing; run pnpm check:deep first, or pack --without-deep for a trial that is not a release`);
  return [`mutation: ${MUTATION_REPORT}, from pnpm check:deep`];
}

export interface Evidence {
  text: string;
  /** Every measure that fails its floor or budget: the pack refuses when there is one. */
  failures: string[];
}

/**
 * The evidence of the rung at `root` released as `version`, gathered after its apps were built.
 * Throws when a report it needs is missing; with `withoutDeep` a missing mutation report is named in
 * the file instead, and the file says it is incomplete.
 */
export function evidence(root: string, version: string, { withoutDeep = false } = {}): Evidence {
  const missing = missingReports(root, { withoutDeep });
  const sections = {
    coverage: coverageEvidence(root),
    mutation: missing.length === 0 ? mutationEvidence(root) : null,
    bundles: bundleEvidence(root),
    ratchet: ratchetEvidence(root),
    ears: earsEvidence(root),
    suiteHealth: suiteHealthEvidence(root)
  };
  const failures = Object.entries(sections).flatMap(([name, section]) => (section?.findings ?? []).map((finding) => `${name}: ${finding}`));
  const file = { schema: 1, version, complete: missing.length === 0, missing, ...sections };
  return { text: `${JSON.stringify(file, null, 2)}\n`, failures };
}
