/**
 * Test what you ship: the browser tests, run against the reader's archive.
 *
 *     pnpm release:pack       # first: writes release-artefacts/
 *     pnpm release:verify
 *
 * `pnpm test:e2e` builds the reader and drives Vite's preview of that build. That tests the
 * source, through a build that is not the one the release ships. This runs the same browser
 * tests against `release-artefacts/tutors-rung-<n>-reader-<version>.zip`, the archive the release
 * carries: it checks the archive against SHA256SUMS, then hands it to Playwright with
 * `TUTORS_E2E_ARTEFACT`, and playwright.config.ts serves it as plain files (serve.ts) instead of
 * building anything.
 *
 * From rung 6 the browser tests include the axe sweep: every kind of page in light, dark and high
 * contrast (tests/e2e/preferences.spec.ts). It is the accessibility check only a drawn page allows,
 * so it belongs here, on what ships. Playwright also writes a JSON report, and this refuses unless
 * the sweep ran and passed: a release is not verified by a suite that quietly lost it.
 *
 * Playwright needs a browser, which is a download, so this is a script of its own that the
 * release workflow runs after `release:pack`. It is not part of `release:check`, which needs no
 * network.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { ROOT } from "./check.ts";
import { OUT, SUMS } from "./pack.ts";
import { readerArchiveName } from "./reader.ts";

/** The reader's archive in `out`, refused unless SHA256SUMS lists it with the hash it has. */
export function shippedReader(root: string = ROOT, out: string = OUT): string {
  const { name, version } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const archive = readerArchiveName(name, version);
  const file = path.join(out, archive);
  if (!fs.existsSync(file) || !fs.existsSync(path.join(out, SUMS))) throw new Error(`${path.relative(root, file)} is not there; run pnpm release:pack first`);
  const listed = fs
    .readFileSync(path.join(out, SUMS), "utf8")
    .split("\n")
    .find((line) => line.endsWith(`  ${archive}`));
  const actual = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  if (listed?.slice(0, 64) !== actual) throw new Error(`${archive} is not the archive SHA256SUMS lists; run pnpm release:pack again`);
  return file;
}

/** The parts of Playwright's JSON report the sweep is read from. */
export interface PlaywrightSuite {
  title: string;
  specs?: { title: string; tests: { status: string }[] }[];
  suites?: PlaywrightSuite[];
}

/** Every test in the report, by title, and whether it ran and passed. */
export function specsIn(report: { suites?: PlaywrightSuite[] }): { title: string; passed: boolean }[] {
  const visit = (suite: PlaywrightSuite): { title: string; passed: boolean }[] => [
    ...(suite.specs ?? []).map((spec) => ({ title: spec.title, passed: spec.tests.length > 0 && spec.tests.every((test) => test.status === "expected") })),
    ...(suite.suites ?? []).flatMap(visit)
  ];
  return (report.suites ?? []).flatMap(visit);
}

/** The axe tests are the ones whose title starts "axe". One line if none ran, or for each that did not pass. */
export function axeSweepProblems(report: { suites?: PlaywrightSuite[] } | undefined): string[] {
  if (report === undefined) return ["the browser tests wrote no report, so the axe sweep cannot be shown to have run"];
  const axe = specsIn(report).filter((spec) => /^axe\b/.test(spec.title));
  if (axe.length === 0) return ['the axe sweep did not run: no browser test is named "axe …"; a release is not verified without it'];
  return axe.filter((spec) => !spec.passed).map((spec) => `the axe sweep failed: ${spec.title}`);
}

if (/[\\/]release[\\/]verify\.ts$/.test(process.argv[1] ?? "")) {
  try {
    const archive = shippedReader();
    process.stdout.write(`release:verify: the browser tests, against ${path.relative(ROOT, archive)}\n`);
    // One command string, not an argument list, so Windows finds pnpm.cmd without a shell warning.
    const report = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "release-verify-")), "report.json");
    const env = { ...process.env, TUTORS_E2E_ARTEFACT: archive, PLAYWRIGHT_JSON_OUTPUT_NAME: report };
    const run = spawnSync("pnpm exec playwright test --reporter=list,json", { cwd: ROOT, stdio: "inherit", shell: true, env });
    const problems = axeSweepProblems(fs.existsSync(report) ? JSON.parse(fs.readFileSync(report, "utf8")) : undefined);
    for (const problem of problems) process.stderr.write(`release:verify: ${problem}\n`);
    process.exitCode = run.status !== 0 ? (run.status ?? 1) : problems.length > 0 ? 1 : 0;
  } catch (error) {
    process.stderr.write(`release:verify: ${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
