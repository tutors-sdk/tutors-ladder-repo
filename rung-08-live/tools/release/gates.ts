/**
 * The tests a release may not ship without.
 *
 * `pnpm check` runs every test, so a failing one already stops `release:check`. What it cannot see
 * is a test that is gone: delete the test that every language has every message, or skip it, and
 * `pnpm check` passes with one test fewer. These gates name the tests a release depends on, run
 * them by name, and refuse unless each ran and passed.
 *
 *   every message in all six languages   Rule 0022, tests/bdd/steps/preferences.steps.ts
 *   the offline accessibility checks     tests/unit/accessibility.test.ts
 *
 * Both run offline in seconds, inside `pnpm check` as well. axe in a browser is not here: it needs
 * a browser download, so `pnpm release:verify` runs it, against the archive.
 */
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

export interface Gate {
  /** What the release depends on, for the refusal. */
  what: string;
  file: string;
  /** The block to run, by name: a describe, or a scenario with every step it needs. */
  block: string;
  /** Part of a test's full name inside that block: the assertion that must have run and passed. */
  test: string;
}

export const GATES: Gate[] = [
  { what: "every message in all six languages (Rule 0022)", file: "tests/bdd/steps/preferences.steps.ts", block: "Scenario: the six catalogues", test: "every catalogue shall hold exactly English's keys, none of them empty" },
  { what: "the offline accessibility checks", file: "tests/unit/accessibility.test.ts", block: "the compiler's accessibility checks", test: "find nothing in any component of the reader" }
];

/** The part of Vitest's JSON report a gate reads. */
export interface TestReport {
  testResults: { assertionResults: { fullName: string; status: string }[] }[];
}

/** One line for each gate that did not run and pass in `report`. */
export function gateProblems(report: TestReport | undefined, gates: Gate[] = GATES): string[] {
  const results = report?.testResults.flatMap((file) => file.assertionResults) ?? [];
  return gates.flatMap((gate) => {
    const ran = results.filter((result) => result.fullName.includes(gate.block) && result.status !== "skipped" && result.status !== "pending");
    if (!ran.some((result) => result.fullName.includes(gate.test))) return [`${gate.what}: the test "${gate.test}" in ${gate.file} did not run; a release does not ship without it`];
    if (ran.some((result) => result.status !== "passed")) return [`${gate.what}: ${gate.file} failed`];
    return [];
  });
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Runs the gates' tests, and only those, and returns Vitest's report, or undefined when it wrote none. */
export function runGates(root: string, gates: Gate[] = GATES): TestReport | undefined {
  const output = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "release-gates-")), "report.json");
  const files = [...new Set(gates.map((gate) => gate.file))].filter((file) => fs.existsSync(path.join(root, file)));
  if (files.length === 0) return undefined;
  const names = gates.map((gate) => escaped(gate.block)).join("|");
  // One command string, not an argument list, so Windows finds pnpm.cmd without a shell warning.
  spawnSync(`pnpm exec vitest run ${files.join(" ")} -t "${names}" --reporter=json --outputFile=${JSON.stringify(output)}`, { cwd: root, encoding: "utf8", shell: true });
  return fs.existsSync(output) ? (JSON.parse(fs.readFileSync(output, "utf8")) as TestReport) : undefined;
}
