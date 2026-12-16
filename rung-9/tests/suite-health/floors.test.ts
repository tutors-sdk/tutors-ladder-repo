import { readFileSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import { describe, expect, it } from "vitest";
import { coverageFloorFindings, raisedFloors, type CoverageFloors, type CoverageSummary } from "../../tools/scripts/checks/coverage-floors.ts";
import { MUTATION_FLOORS_PATH, mutationFloorFindings, ranNoTests, raisedMutationFloors, type MutationFloors, type MutationReport } from "../../tools/scripts/checks/mutation-floors.ts";
import { REPO_ROOT } from "../../tools/scripts/checks/lib/repo.ts";

/**
 * The two vitest configurations, loaded by a path tsc does not follow. Rung 8's configurations were
 * never type-checked, and they do not pass: @sveltejs/vite-plugin-svelte is built against vite 8 and
 * vitest 3.2 against vite 7, so `plugins: [svelte()]` is a type error that runs perfectly well.
 */
const config = (name: string) => import(/* @vite-ignore */ `../../${name}`) as Promise<Record<string, unknown>>;
const vitestConfig = (await config("vitest.config.ts")).default;
const mutationModule = await config("vitest.config.mutation.ts");
const mutationConfig = mutationModule.default;
const workspaceSources = mutationModule.workspaceSources as { find: RegExp; replacement: string }[];

/**
 * The coverage and mutation floors (tools/scripts/checks/{coverage,mutation}-floors.ts), and the
 * configuration that has to agree with them. Upstream proves these with a feature file of its own
 * (test-quality-ratchets.feature); the ladder keeps the scenarios that apply, as plain tests.
 */
const counts = (covered: number, total: number) => ({ covered, total, pct: total ? (100 * covered) / total : 100 });
const file = (covered: number, total: number) => ({ statements: counts(covered, total), branches: counts(covered, total), functions: counts(covered, total), lines: counts(covered, total) });
const floor = (n: number) => ({ statements: n, branches: n, functions: n, lines: n });

describe("coverage floors", () => {
  const summary: CoverageSummary = {
    total: file(90, 100),
    [join(REPO_ROOT, "src/course/a.ts")]: file(80, 100),
    [join(REPO_ROOT, "src/ui/b.ts")]: file(10, 10)
  };

  it("pass when every scope is at or a little above its floor", () => {
    const floors: CoverageFloors = { staleMargin: 2, global: floor(89), packages: { "src/course/**": floor(79) } };
    expect(coverageFloorFindings(summary, floors)).toEqual([]);
  });

  it("fail a package below its floor, and the total below its floor", () => {
    const floors: CoverageFloors = { staleMargin: 2, global: floor(91), packages: { "src/course/**": floor(81) } };
    expect(coverageFloorFindings(summary, floors).filter((f) => f.endsWith("lines 80% < floor 81%") || f.includes("total lines"))).toEqual([
      "below-floor: src/course/** lines 80% < floor 81%",
      "below-floor: total lines 90% < floor 91%"
    ]);
  });

  it("fail a floor the measure has risen past by the margin, so floors follow the suite up", () => {
    const floors: CoverageFloors = { staleMargin: 2, global: floor(85), packages: {} };
    expect(coverageFloorFindings(summary, floors)).toContain("stale-floor: total lines 90% >= floor 85% + 2; raise it to 90");
  });

  it("raise floors to the measure when updated, and never lower one", () => {
    const floors: CoverageFloors = { staleMargin: 2, global: floor(95), packages: { "src/course/**": floor(50) } };
    const raised = raisedFloors(summary, floors);
    expect(raised.global.lines).toBe(95);
    expect(raised.packages["src/course/**"].lines).toBe(80);
  });

  it("are the floors the coverage run itself enforces", async () => {
    const floors = JSON.parse(readFileSync(join(REPO_ROOT, "reports/coverage-floors.json"), "utf8")) as CoverageFloors;
    const thresholds = (vitestConfig as { test: { coverage: { thresholds: Record<string, unknown> } } }).test.coverage.thresholds;
    expect(thresholds).toEqual({ ...floors.global, ...floors.packages });
    expect(Object.keys(floors.packages).length).toBeGreaterThan(0);
  });
});

describe("mutation floors", () => {
  const mutant = (status: string, testsCompleted = 1) => ({ status, coveredBy: ["t1"], testsCompleted });
  const report: MutationReport = {
    files: {
      "src/a.ts": { mutants: [mutant("Killed"), mutant("Killed"), mutant("Killed"), mutant("Survived")] },
      "src/b.ts": { mutants: [mutant("Killed"), mutant("NoCoverage")] }
    }
  };
  const floors: MutationFloors = { staleMargin: 2, files: { "src/a.ts": 74, "src/b.ts": 50 } } as MutationFloors;

  it("pass when each module is at or a little above its own floor", () => {
    expect(mutationFloorFindings(report, floors)).toEqual([]);
  });

  it("fail a module below its floor, a module with no floor and a floor nothing measured", () => {
    const findings = mutationFloorFindings(report, { staleMargin: 2, files: { "src/a.ts": 80, "src/c.ts": 60 } } as MutationFloors);
    expect(findings).toEqual([
      "below-floor: src/a.ts 75% < floor 80%",
      "unfloored: src/b.ts scored 50% and has no floor",
      "unmeasured: src/c.ts has a floor but was not mutated"
    ]);
  });

  it("leave out the modules a partial run did not mutate", () => {
    const partial: MutationReport = { files: { "src/a.ts": report.files["src/a.ts"] } };
    expect(mutationFloorFindings(partial, floors, REPO_ROOT, { partial: true })).toEqual([]);
  });

  it("refuse mutants that survived without running a test, the failure upstream met with Vitest 5", () => {
    const silent: MutationReport = { files: { "src/a.ts": { mutants: [mutant("Survived", 0), mutant("Survived", 0)] } } };
    expect(ranNoTests(silent)).toEqual({ "src/a.ts": 2 });
    expect(mutationFloorFindings(silent, { staleMargin: 2, files: { "src/a.ts": 0 } } as MutationFloors)).toEqual([
      "ran-no-tests: src/a.ts 2 covered mutant(s) survived without running a test; the runner is not selecting them"
    ]);
    expect(ranNoTests(report)).toEqual({});
  });

  it("raise floors to the scores when updated, and never lower one", () => {
    expect(raisedMutationFloors(report, { staleMargin: 2, files: { "src/a.ts": 90, "src/b.ts": 10 } } as MutationFloors).files).toEqual({ "src/a.ts": 90, "src/b.ts": 50 });
  });

  it("give every module Stryker mutates a floor, and no floor to a module it does not", () => {
    const mutate = (JSON.parse(readFileSync(join(REPO_ROOT, "stryker.config.json"), "utf8")).mutate as string[]).map((path) => path.replace("[[]", "["));
    const recorded = Object.keys((JSON.parse(readFileSync(MUTATION_FLOORS_PATH, "utf8")) as MutationFloors).files);
    expect(recorded.sort()).toEqual(mutate.sort());
  });

  it("resolve every workspace package to its source, so a mutant in the sandbox is the module a test loads", async () => {
    const { createRequire } = await import("node:module");
    const { realpathSync } = await import("node:fs");
    const require = createRequire(join(REPO_ROOT, "tests/bdd/steps/x.ts"));
    const resolveAlias = (id: string) => {
      const alias = workspaceSources.find(({ find }) => find.test(id));
      return alias && id.replace(alias.find, alias.replacement);
    };
    for (const [id, file] of [
      ["@tutors/realtime", "src/services/community/realtime/src/index.ts"],
      ["@tutors/rules/quiz", "src/course/rules/quiz/index.ts"],
      ["@tutors/ui-primitives/utils/sanitize", "src/ui/primitives/src/utils/sanitize.ts"]
    ]) {
      expect(resolveAlias(id)).toBe(join(REPO_ROOT, file).replaceAll("\\", "/"));
      // What pnpm's workspace link resolves to, outside a sandbox: the same file.
      expect(realpathSync(require.resolve(id))).toBe(realpathSync(join(REPO_ROOT, file)));
    }
  });

  it("collect only suites the main run collects too, resolved the way the main run resolves them", () => {
    type Project = { resolve?: { alias?: unknown; conditions?: string[] }; test: { name: string; include: string[]; exclude?: string[] } };
    const projects = (config: unknown) => (config as { test: { projects: Project[] } }).test.projects;
    const main = Object.fromEntries(projects(vitestConfig).map((p) => [p.test.name, p]));
    for (const project of projects(mutationConfig)) {
      const twin = main[project.test.name];
      // The main run's resolution, then each workspace package's exports, resolved to its sources.
      expect(project.resolve?.conditions).toEqual(twin.resolve?.conditions);
      expect((project.resolve?.alias as unknown[]).slice(0, (twin.resolve?.alias as unknown[]).length)).toEqual(twin.resolve?.alias);
      expect((project.resolve?.alias as unknown[]).slice((twin.resolve?.alias as unknown[]).length)).toEqual(workspaceSources);
      for (const suite of project.test.include.filter((path) => !path.startsWith("tests/fuzz/"))) {
        const collected = twin.test.include.some((glob) => matchesGlob(suite, glob)) && !(twin.test.exclude ?? []).some((glob) => matchesGlob(suite, glob));
        expect(collected, `${project.test.name}: ${suite}`).toBe(true);
      }
    }
  });
});
