import { describe, expect, it } from "vitest";
import { loosenings } from "../../tools/scripts/checks/ratchets.ts";

/** tools/scripts/checks/ratchets.ts: what counts as loosening a floor, a budget or a list of findings. */
describe("ratchets", () => {
  const floors = (files: Record<string, number>, staleMargin = 2) => JSON.stringify({ $comment: "x", staleMargin, files });

  it("refuses a mutation floor lowered or removed, and a stale margin widened", () => {
    const base = floors({ "src/a.ts": 80, "src/b.ts": 70 });
    expect(loosenings("reports/mutation-floors.json", base, floors({ "src/a.ts": 79, "src/b.ts": 75 }))).toEqual(["lowered: reports/mutation-floors.json files/src/a.ts 80 -> 79"]);
    expect(loosenings("reports/mutation-floors.json", base, floors({ "src/a.ts": 80 }))).toEqual(["removed: reports/mutation-floors.json files/src/b.ts (was 70)"]);
    expect(loosenings("reports/mutation-floors.json", base, floors({ "src/a.ts": 80, "src/b.ts": 70 }, 5))).toEqual(["raised: reports/mutation-floors.json staleMargin 2 -> 5"]);
  });

  it("allows a floor raised, a module added and a margin narrowed", () => {
    expect(loosenings("reports/mutation-floors.json", floors({ "src/a.ts": 80 }), floors({ "src/a.ts": 90, "src/c.ts": 50 }, 1))).toEqual([]);
  });

  it("refuses a coverage floor lowered, globally or for a package", () => {
    const base = JSON.stringify({ staleMargin: 2, global: { lines: 80 }, packages: { "src/x/**": { lines: 90 } } });
    const current = JSON.stringify({ staleMargin: 2, global: { lines: 81 }, packages: { "src/x/**": { lines: 89 } } });
    expect(loosenings("reports/coverage-floors.json", base, current)).toEqual(["lowered: reports/coverage-floors.json packages/src/x/**/lines 90 -> 89"]);
  });

  it("refuses a bundle ceiling raised or removed, and allows one lowered", () => {
    const base = JSON.stringify({ headroom: 0.05, apps: { reader: { jsGzipBytes: 1000, cssGzipBytes: 100 } } });
    expect(loosenings("reports/bundle-budgets.json", base, JSON.stringify({ headroom: 0.05, apps: { reader: { jsGzipBytes: 1001, cssGzipBytes: 90 } } }))).toEqual([
      "raised: reports/bundle-budgets.json apps/reader/jsGzipBytes 1000 -> 1001"
    ]);
    expect(loosenings("reports/bundle-budgets.json", base, JSON.stringify({ headroom: 0.05, apps: {} }))).toHaveLength(2);
    expect(loosenings("reports/bundle-budgets.json", base, JSON.stringify({ headroom: 0.1, apps: { reader: { jsGzipBytes: 1000, cssGzipBytes: 100 } } }))).toEqual([
      "raised: reports/bundle-budgets.json headroom 0.05 -> 0.1"
    ]);
  });

  it("refuses a known finding added, and allows one removed or a comment changed", () => {
    const base = "# header\nskip: a.test.ts :: x\nskip: b.test.ts :: y\n";
    expect(loosenings("reports/suite-health-known-findings.txt", base, "# new header\nskip: a.test.ts :: x\n")).toEqual([]);
    expect(loosenings("reports/suite-health-known-findings.txt", base, base + "only: c.test.ts :: z\n")).toEqual(["added: reports/suite-health-known-findings.txt only: c.test.ts :: z"]);
  });

  it("refuses a change to rung 8's manifest unless it is what rung 8's src/ holds, and a ratcheted file deleted", () => {
    const manifest = "tests/conformance/rung-8-src.sha256";
    const [was, now, other] = ["a", "b", "c"].map((digit) => digit.repeat(64));
    const rung8 = new Map([["src/x", now]]);
    expect(loosenings(manifest, `${was}  src/x\n`, `${now}  src/x\n`, rung8)).toEqual([]);
    expect(loosenings(manifest, `${was}  src/x\n`, `${other}  src/x\n`, rung8)).toEqual([`changed: ${manifest} is not rung 8's src/: 1 difference(s), the first changed: src/x`]);
    expect(loosenings(manifest, `${was}  src/x\n`, `${now}  src/x\n${other}  src/y\n`, rung8)).toEqual([`changed: ${manifest} is not rung 8's src/: 1 difference(s), the first added: src/y`]);
    expect(loosenings(manifest, `${was}  src/x\n`, "", rung8)).toEqual([`changed: ${manifest} is not rung 8's src/: 1 difference(s), the first missing: src/x`]);
    expect(loosenings(manifest, `${was}  src/x\n`, `${now}  src/x\n`)).toEqual([`changed: ${manifest}, and rung 8 is not here to compare it with`]);
    expect(loosenings(manifest, `${was}  src/x\n`, `${was}  src/x\r\n`)).toEqual([]);
    expect(loosenings("reports/coverage-floors.json", "{}", null)).toEqual(["removed: reports/coverage-floors.json"]);
  });
});
