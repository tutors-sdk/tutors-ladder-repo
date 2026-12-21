/**
 * Mutation score floors. Stryker's break threshold guards the score across every
 * module at once, so one strong module can hide a weak one. This check holds each
 * mutated module to its own floor and, like the coverage floors, fails once a score
 * rises `staleMargin` points above its floor until the floor is raised.
 *
 *   pnpm test:mutation                                 # writes reports/mutation/mutation.json
 *   pnpm check:mutation-floors                         # below-floor, stale-floor, unfloored findings
 *   pnpm check:mutation-floors --update                # raise floors to the measured scores
 *   pnpm check:mutation-floors --partial               # a run of some modules (stryker run --mutate ...)
 *
 * Floors live in reports/mutation-floors.json.
 *
 * Lifted from the mono-repo's scripts/checks/mutation-floors.ts. Trimmed: the nightly run over every
 * module and its CI summary (rung 10). Added: `ran-no-tests`. Upstream found Stryker's Vitest
 * runner filtering each mutant's run by a test name Vitest 5 no longer matched, so every mutant ran
 * no test and survived; a score of 22 looked like a weak suite rather than a broken run. A covered
 * mutant that survived without running a test is refused here, whatever the floors say.
 * `--partial` leaves out the modules a run did not mutate, for the worked failures.
 */
import { writeFileSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT, readText, toPosix } from "./lib/repo.ts";

export interface MutationFloors {
  staleMargin: number;
  files: Record<string, number>;
}

/** The parts of Stryker's JSON report (mutation-testing-report-schema) this check reads. */
export interface MutationReport {
  files: Record<string, { mutants: { status: string; coveredBy?: string[]; testsCompleted?: number }[] }>;
}

const DETECTED = new Set(["Killed", "Timeout"]);
const UNDETECTED = new Set(["Survived", "NoCoverage"]);

/** Stryker's mutation score: detected over detected plus undetected. Errors and ignored mutants do not count. */
export function mutationScore(statuses: string[]): number {
  const detected = statuses.filter((s) => DETECTED.has(s)).length;
  const valid = detected + statuses.filter((s) => UNDETECTED.has(s)).length;
  return valid === 0 ? 100 : (100 * detected) / valid;
}

/** Every mutant's status per module, keyed by repo-relative path. */
export function moduleStatuses(report: MutationReport, root: string = REPO_ROOT): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(report.files).map(([file, { mutants }]) => [isAbsolute(file) ? toPosix(file, root) : file, mutants.map((m) => m.status)])
  );
}

/** Score per module, keyed by repo-relative path. */
export function moduleScores(report: MutationReport, root: string = REPO_ROOT): Record<string, number> {
  return Object.fromEntries(
    Object.entries(moduleStatuses(report, root)).map(([file, statuses]) => [file, Number(mutationScore(statuses).toFixed(2))])
  );
}

/**
 * Mutants that survived without running a test, per module: a test covers the mutant, yet no test
 * completed against it. That is the runner failing to select the tests, not the suite failing to
 * notice, and it reads as a weak score. Upstream's every mutant did it; rung 9's first run did it for
 * one module (see vitest.config.mutation.ts).
 */
export function ranNoTests(report: MutationReport, root: string = REPO_ROOT): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [file, { mutants }] of Object.entries(report.files)) {
    const silent = mutants.filter((m) => m.status === "Survived" && (m.coveredBy?.length ?? 0) > 0 && m.testsCompleted === 0).length;
    if (silent > 0) out[isAbsolute(file) ? toPosix(file, root) : file] = silent;
  }
  return out;
}

/** Every way the report disagrees with the recorded floors, sorted. Empty means the check passes. */
export function mutationFloorFindings(report: MutationReport, floors: MutationFloors, root: string = REPO_ROOT, { partial = false } = {}): string[] {
  const scores = moduleScores(report, root);
  const findings: string[] = Object.entries(ranNoTests(report, root)).map(
    ([file, count]) => `ran-no-tests: ${file} ${count} covered mutant(s) survived without running a test; the runner is not selecting them`
  );
  for (const [file, score] of Object.entries(scores)) {
    const floor = floors.files[file];
    if (floor === undefined) findings.push(`unfloored: ${file} scored ${score}% and has no floor`);
    else if (score < floor) findings.push(`below-floor: ${file} ${score}% < floor ${floor}%`);
    else if (score >= floor + floors.staleMargin)
      findings.push(`stale-floor: ${file} ${score}% >= floor ${floor}% + ${floors.staleMargin}; raise it to ${Math.floor(score)}`);
  }
  for (const file of Object.keys(floors.files)) {
    if (!(file in scores) && !partial) findings.push(`unmeasured: ${file} has a floor but was not mutated`);
  }
  return findings.sort();
}

/** Floors raised to the measured scores, rounded down; modules without a floor get one. A floor is never lowered. */
export function raisedMutationFloors(report: MutationReport, floors: MutationFloors, root: string = REPO_ROOT): MutationFloors {
  const files = { ...floors.files };
  for (const [file, score] of Object.entries(moduleScores(report, root))) {
    files[file] = Math.max(files[file] ?? 0, Math.floor(score));
  }
  return { ...floors, files };
}

export const MUTATION_FLOORS_PATH = resolve(REPO_ROOT, "reports/mutation-floors.json");

/** The value after `--name`, if given. */
function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function main() {
  const args = process.argv.slice(2);
  const valued = new Set(["--floors"].flatMap((name) => option(args, name) ?? []));
  const reportPath = resolve(args.find((a) => !a.startsWith("--") && !valued.has(a)) ?? "reports/mutation/mutation.json");
  const floorsPath = resolve(option(args, "--floors") ?? MUTATION_FLOORS_PATH);
  const report: MutationReport = JSON.parse(readText(reportPath));
  const floors: MutationFloors = JSON.parse(readText(floorsPath));
  if (args.includes("--update")) {
    if (Object.keys(ranNoTests(report)).length > 0) throw new Error("refusing to set floors from a run in which covered mutants ran no test");
    writeFileSync(floorsPath, JSON.stringify(raisedMutationFloors(report, floors), null, 2) + "\n");
    process.stdout.write(`raised floors in ${toPosix(floorsPath)}\n`);
    return;
  }
  for (const [file, score] of Object.entries(moduleScores(report))) process.stdout.write(`  ${score.toFixed(2).padStart(6)}%  ${file}\n`);
  const findings = mutationFloorFindings(report, floors, REPO_ROOT, { partial: args.includes("--partial") });
  for (const finding of findings) process.stdout.write(finding + "\n");
  if (findings.length > 0) process.exit(1);
  process.stdout.write("mutation floors hold\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
