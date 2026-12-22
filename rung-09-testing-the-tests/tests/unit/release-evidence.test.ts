/**
 * Rung 9's part of a release: the floors it is held to from one release to the next (floors.ts) and
 * the evidence it carries (evidence.ts). Each test writes what it needs into a temporary folder, so
 * none depends on a check having been run on this machine.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { ROOT } from "../../tools/release/check.ts";
import { RELEASED } from "../../tools/release/contract.ts";
import { COVERAGE_SUMMARY, evidenceName, missingReports, MUTATION_REPORT } from "../../tools/release/evidence.ts";
import { currentFloors, floorChanges, floorProblems, FLOORS_RECORD, floorsRecord, HELD } from "../../tools/release/floors.ts";

const coverage = (lines: number) => JSON.stringify({ staleMargin: 3, global: { statements: 80, branches: 70, functions: 70, lines }, packages: {} });
const budgets = (js: number) => JSON.stringify({ headroom: 0.05, apps: { reader: { jsGzipBytes: js, cssGzipBytes: 10, largestJsChunkGzipBytes: 5 } } });

/** A folder holding the rung's floors files, and a record of them released as 1.0.0. */
function releasedRung(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-floors-"));
  for (const file of HELD) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(root, file));
  }
  fs.mkdirSync(path.join(root, RELEASED), { recursive: true });
  fs.writeFileSync(path.join(root, RELEASED, "release.json"), JSON.stringify({ version: "1.0.0" }));
  fs.writeFileSync(path.join(root, RELEASED, FLOORS_RECORD), floorsRecord(root));
  return root;
}

describe("the floors a release is held to", () => {
  it("holds every ratcheted file but rung 8's src/ manifest, which is not a floor", () => {
    expect(HELD).toContain("reports/coverage-floors.json");
    expect(HELD).toContain("reports/bundle-budgets.json");
    expect(HELD).toContain("reports/ears-audit-baseline.txt");
    expect(HELD.some((file) => file.endsWith(".sha256"))).toBe(false);
    expect(Object.keys(currentFloors(ROOT)).sort()).toEqual([...HELD].sort());
  });

  it("allows a floor raised, a budget lowered and a known finding fixed", () => {
    const released = { "reports/coverage-floors.json": coverage(80), "reports/bundle-budgets.json": budgets(100), "reports/suite-health-known-findings.txt": "a\nb\n" };
    const current = { "reports/coverage-floors.json": coverage(81), "reports/bundle-budgets.json": budgets(90), "reports/suite-health-known-findings.txt": "a\n" };
    expect(floorChanges(released, current, "1.0.0")).toEqual([]);
  });

  it("refuses a floor lowered, a budget raised, a known finding added and a file removed, naming the release", () => {
    const released = {
      "reports/coverage-floors.json": coverage(80),
      "reports/bundle-budgets.json": budgets(100),
      "reports/suite-health-known-findings.txt": "# known\na\n",
      "reports/mutation-floors.json": JSON.stringify({ staleMargin: 3, files: { "src/a.ts": 50 } })
    };
    const current = { "reports/coverage-floors.json": coverage(79), "reports/bundle-budgets.json": budgets(101), "reports/suite-health-known-findings.txt": "# known\na\nb\n" };
    const tail = ", looser than 1.0.0 was released with; floors only go up, budgets down, and known findings only shrink";
    expect(floorChanges(released, current, "1.0.0")).toEqual([
      `lowered: reports/coverage-floors.json global/lines 80 -> 79${tail}`,
      `raised: reports/bundle-budgets.json apps/reader/jsGzipBytes 100 -> 101${tail}`,
      `added: reports/suite-health-known-findings.txt b${tail}`,
      `removed: reports/mutation-floors.json${tail}`
    ]);
  });

  it("compares the rung's floors with the record release:record wrote, and says nothing before there is one", () => {
    const root = releasedRung();
    expect(floorProblems(root)).toEqual([]);
    const file = path.join(root, "reports", "mutation-floors.json");
    const floors = JSON.parse(fs.readFileSync(file, "utf8"));
    const [module] = Object.keys(floors.files);
    floors.files[module!] -= 1;
    fs.writeFileSync(file, JSON.stringify(floors, null, 2));
    expect(floorProblems(root)).toEqual([
      `lowered: reports/mutation-floors.json files/${module} ${floors.files[module!] + 1} -> ${floors.files[module!]}, looser than 1.0.0 was released with; floors only go up, budgets down, and known findings only shrink`
    ]);
    fs.rmSync(path.join(root, RELEASED, FLOORS_RECORD));
    expect(floorProblems(root)).toEqual([]);
  });
});

describe("the evidence a release carries", () => {
  it("is named for the rung and the version", () => {
    expect(evidenceName("tutors-rung-9", "1.2.3")).toBe("tutors-rung-09-evidence-1.2.3.json");
  });

  it("needs pnpm check's coverage summary always, and check:deep's mutation report unless it is a trial", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-evidence-"));
    expect(() => missingReports(root)).toThrow(`${COVERAGE_SUMMARY} is missing; run pnpm check first`);
    expect(() => missingReports(root, { withoutDeep: true })).toThrow(`${COVERAGE_SUMMARY} is missing`);
    fs.mkdirSync(path.join(root, "coverage"));
    fs.writeFileSync(path.join(root, COVERAGE_SUMMARY), "{}");
    expect(() => missingReports(root)).toThrow(`${MUTATION_REPORT} is missing; run pnpm check:deep first, or pack --without-deep for a trial that is not a release`);
    expect(missingReports(root, { withoutDeep: true })).toEqual([`mutation: ${MUTATION_REPORT}, from pnpm check:deep`]);
    fs.mkdirSync(path.dirname(path.join(root, MUTATION_REPORT)), { recursive: true });
    fs.writeFileSync(path.join(root, MUTATION_REPORT), "{}");
    expect(missingReports(root)).toEqual([]);
  });
});
