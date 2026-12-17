/**
 * Every gate's worked failure, done for real.
 *
 *   pnpm check:worked-failures                       # all of them (about twenty minutes)
 *   pnpm check:worked-failures ears-audit fuzzing    # just these
 *
 * docs/the-assurance.md shows, for each gate, a small patch that breaks the code or weakens a test,
 * the command that catches it, and what that command prints. A worked failure in a document goes
 * stale silently: the patch stops applying, or the check stops catching it, and the page still reads
 * well. So each one is also an entry in tests/worked-failures/manifest.json, and this script, for
 * each: applies the patch with `git apply`, runs the command, and requires that it fails and prints
 * every line the entry expects; then it takes the patch back out, whatever happened. It also checks
 * that the document still quotes the patch and those lines, so the page and the proof cannot drift.
 *
 * It is not part of `pnpm check`, nor `pnpm check:deep`: it builds, mutates and drives a browser, and
 * it is a check of the checks, run when one of them changes. `git apply` works outside a repository,
 * so it runs in a `git archive` extraction too; an entry that needs history (`ratchets`, which
 * compares with the last commit) says so and is skipped there.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT } from "./checks/lib/repo.ts";

export interface WorkedFailure {
  gate: string;
  patch: string;
  command: string;
  expect: string[];
  /** Run after the patch is taken out, to put back what the command left behind (a build). */
  after?: string;
  needsGit?: boolean;
}

export const MANIFEST = join(REPO_ROOT, "tests/worked-failures/manifest.json");
export const DOC = join(REPO_ROOT, "docs/the-assurance.md");

export function readManifest(): WorkedFailure[] {
  return JSON.parse(readFileSync(MANIFEST, "utf8")).failures;
}

/** What the document fails to quote: the patch's name and every expected line, verbatim. */
export function unquoted(doc: string, failure: WorkedFailure): string[] {
  return [failure.patch, failure.command, ...failure.expect].filter((text) => !doc.includes(text));
}

const plain = (text: string) => text.replace(/\x1b\[[0-9;]*m/g, "").replaceAll("\r\n", "\n");

/**
 * `git apply` as if outside any repository, so the patch's paths are the rung's own whether the rung
 * is a folder of the ladder's repository or an extraction of it, and its line endings are LF as written.
 */
function git(args: string[]): void {
  execFileSync("git", ["-c", "core.autocrlf=false", ...args], {
    cwd: REPO_ROOT,
    stdio: ["ignore", "ignore", "pipe"],
    env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(REPO_ROOT) }
  });
}

function inGit(): boolean {
  return spawnSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: REPO_ROOT, stdio: "ignore" }).status === 0;
}

function run(failure: WorkedFailure): string[] {
  const patch = join(REPO_ROOT, "tests/worked-failures", failure.patch);
  git(["apply", "--check", patch]);
  git(["apply", patch]);
  try {
    const started = Date.now();
    // The output goes to a file, not a pipe: on Windows a pipe to a Vitest run with coverage was left
    // waiting, with every worker idle, and never returned.
    const dir = mkdtempSync(join(tmpdir(), "worked-failure-"));
    const log = join(dir, "output.txt");
    const fd = openSync(log, "w");
    let result;
    try {
      result = spawnSync(failure.command, { cwd: REPO_ROOT, shell: true, stdio: ["ignore", fd, fd] });
    } finally {
      closeSync(fd);
    }
    const output = plain(readFileSync(log, "utf8"));
    rmSync(dir, { recursive: true, force: true });
    const seconds = Math.round((Date.now() - started) / 1000);
    const problems: string[] = [];
    if (result.status === 0) problems.push(`the command passed with ${failure.patch} applied`);
    for (const line of failure.expect) if (!output.includes(line)) problems.push(`it did not print: ${line}`);
    process.stdout.write(`  ${failure.gate}: exit ${result.status} in ${seconds} s\n`);
    if (process.env.WORKED_FAILURES_VERBOSE) process.stdout.write(output + "\n");
    return problems;
  } finally {
    git(["apply", "-R", patch]);
    if (failure.after) spawnSync(failure.after, { cwd: REPO_ROOT, shell: true, stdio: "ignore" });
  }
}

function main(argv: string[]) {
  const failures = readManifest().filter((f) => argv.length === 0 || argv.includes(f.gate));
  const doc = readFileSync(DOC, "utf8");
  const hasHistory = inGit();
  let failed = 0;
  for (const failure of failures) {
    process.stdout.write(`${failure.gate} (${failure.patch}): ${failure.command}\n`);
    const problems = unquoted(doc, failure).map((text) => `docs/the-assurance.md does not quote: ${text}`);
    if (failure.needsGit && !hasHistory) process.stdout.write("  skipped: it compares with the last commit, and this copy has no history\n");
    else problems.push(...run(failure));
    for (const problem of problems) process.stdout.write(`  FAIL ${problem}\n`);
    if (problems.length > 0) failed += 1;
  }
  process.stdout.write(failed ? `worked failures: ${failed} of ${failures.length} no longer fail as documented\n` : `worked failures: all ${failures.length} fail as documented\n`);
  if (failed) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
