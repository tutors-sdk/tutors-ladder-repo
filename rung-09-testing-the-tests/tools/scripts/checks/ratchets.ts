/**
 * Floors only go up, budgets only go down, and known findings only shrink. Every check that compares
 * against a number or a list in reports/ would pass if the number or the list were simply changed, so
 * this check compares each of those files with what was committed, and refuses a change that loosens
 * one.
 *
 *   pnpm check:ratchets                  # the working tree against HEAD: the change being made
 *   pnpm check:ratchets --base main      # a branch against where it started, as a reviewer would
 *
 * What counts as loosening:
 *
 *   reports/mutation-floors.json         a floor lowered or removed; staleMargin raised
 *   reports/coverage-floors.json         a floor lowered or removed; staleMargin raised
 *   reports/bundle-budgets.json          a ceiling or the headroom raised, or a ceiling removed
 *   reports/*.txt                        a finding added (a line that is not a comment)
 *   tests/conformance/rung-8-src.sha256  a change that does not match rung 8's own src/, file for file
 *
 * The manifest is a record of another rung, so it has no looser or tighter: it may change only when
 * rung 8's src/ did, and only to exactly what that src/ holds. Rung 8 is read from the folder beside
 * this one, in the same checkout. Where rung 9 stands alone there is no rung 8 to match, and any
 * change is refused.
 *
 * Tightening is always allowed, and so is a new file. Upstream keeps the same rule in review (a raised
 * bundle ceiling "needs a reason in the PR"); the ladder makes it a check, because a rung is read as
 * an example of what good looks like.
 *
 * It needs git, to read what was committed. In a copy with no history (a `git archive` extraction)
 * there is nothing to compare with, and it says so and passes; the comparison itself is unit-tested
 * in tests/suite-health/ratchets.test.ts, which runs everywhere.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT, readText } from "./lib/repo.ts";
import { hashWorkingTree, type Manifest, parseManifest, srcDifferences } from "./src-unchanged.ts";

/** Rung 8, beside this rung in the ladder's checkout. */
const RUNG_8 = "../rung-08-live";

export const RATCHETED: readonly string[] = [
  "reports/mutation-floors.json",
  "reports/coverage-floors.json",
  "reports/bundle-budgets.json",
  "reports/ears-audit-baseline.txt",
  "reports/suite-health-known-findings.txt",
  "reports/a11y-known-violations.txt",
  "tests/conformance/rung-8-src.sha256"
];

type Json = Record<string, unknown>;

/** Every number under an object, by its path: `files/src/a.ts`, `global/lines`. */
function numbers(value: unknown, path = ""): Map<string, number> {
  const out = new Map<string, number>();
  if (typeof value === "number") out.set(path, value);
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value as Json)) for (const [p, n] of numbers(child, path ? `${path}/${key}` : key)) out.set(p, n);
  }
  return out;
}

/** Numbers that must not fall (`up`) or must not rise (`down`), and must not disappear. */
function compareNumbers(file: string, base: Json, current: Json, direction: "up" | "down", keep: (path: string) => boolean): string[] {
  const before = numbers(base);
  const after = numbers(current);
  const findings: string[] = [];
  for (const [path, was] of before) {
    if (!keep(path)) continue;
    const now = after.get(path);
    if (now === undefined) findings.push(`removed: ${file} ${path} (was ${was})`);
    else if (direction === "up" && now < was) findings.push(`lowered: ${file} ${path} ${was} -> ${now}`);
    else if (direction === "down" && now > was) findings.push(`raised: ${file} ${path} ${was} -> ${now}`);
  }
  return findings;
}

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));

/** A changed manifest is accepted only when it lists exactly what rung 8's src/ holds. */
function manifestFindings(file: string, base: string, current: string, rung8: Manifest | null): string[] {
  if (base.replaceAll("\r\n", "\n") === current.replaceAll("\r\n", "\n")) return [];
  if (rung8 === null) return [`changed: ${file}, and rung 8 is not here to compare it with`];
  const differences = srcDifferences(rung8, parseManifest(current));
  return differences.length === 0 ? [] : [`changed: ${file} is not rung 8's src/: ${differences.length} difference(s), the first ${differences[0]}`];
}

/**
 * Every way `current` loosens `base`, for one ratcheted file. Empty means it holds or tightens.
 * `rung8` is rung 8's src/, hashed; only the manifest is compared with it.
 */
export function loosenings(file: string, base: string, current: string | null, rung8: Manifest | null = null): string[] {
  if (current === null) return [`removed: ${file}`];
  if (file.endsWith(".sha256")) return manifestFindings(file, base, current, rung8);
  if (file.endsWith(".txt")) {
    const known = new Set(lines(base));
    return lines(current)
      .filter((line) => !known.has(line))
      .map((line) => `added: ${file} ${line}`);
  }
  const before = JSON.parse(base) as Json;
  const after = JSON.parse(current) as Json;
  if (file.endsWith("bundle-budgets.json")) return compareNumbers(file, before, after, "down", (path) => path.startsWith("apps/") || path === "headroom");
  const findings = compareNumbers(file, before, after, "up", (path) => path !== "staleMargin");
  if (typeof before.staleMargin === "number" && typeof after.staleMargin === "number" && after.staleMargin > before.staleMargin) {
    findings.push(`raised: ${file} staleMargin ${before.staleMargin} -> ${after.staleMargin}`);
  }
  return findings;
}

/** The committed text of a rung file at a git revision, or null when it did not exist there. */
function committed(base: string, file: string, root: string): string | null {
  try {
    return execFileSync("git", ["show", `${base}:./${file}`], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString("utf8");
  } catch {
    return null;
  }
}

function inGit(root: string): boolean {
  try {
    execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: root, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** Rung 8's src/, hashed from the folder beside this rung, or null when it is not there. */
function rung8Src(root: string): Manifest | null {
  const rung8 = join(root, RUNG_8);
  return existsSync(join(rung8, "src")) ? hashWorkingTree(rung8) : null;
}

export function ratchetFindings(base = "HEAD", root: string = REPO_ROOT): string[] {
  return RATCHETED.flatMap((file) => {
    const before = committed(base, file, root);
    if (before === null) return [];
    const path = join(root, file);
    return loosenings(file, before, existsSync(path) ? readText(path) : null, file.endsWith(".sha256") ? rung8Src(root) : null);
  });
}

function main(argv: string[]) {
  const at = argv.indexOf("--base");
  const base = at >= 0 ? argv[at + 1] : "HEAD";
  if (!inGit(REPO_ROOT)) {
    process.stdout.write("ratchets: not a git checkout, so there is nothing committed to compare with\n");
    return;
  }
  const findings = ratchetFindings(base);
  for (const finding of findings) process.stdout.write(finding + "\n");
  if (findings.length > 0) {
    process.stdout.write(`ratchets: ${findings.length} loosened against ${base}. Floors only go up, budgets down, and known findings only shrink.\n`);
    process.exit(1);
  }
  process.stdout.write(`ratchets: ${RATCHETED.length} files hold against ${base}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
