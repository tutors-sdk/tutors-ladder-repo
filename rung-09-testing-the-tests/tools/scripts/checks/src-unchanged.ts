/**
 * Rung 9 adds no product change: its src/ is rung 8's, file for file and byte for byte. This check
 * holds it to that.
 *
 *   node tools/scripts/checks/src-unchanged.ts                 # compare src/ with the manifest
 *   node tools/scripts/checks/src-unchanged.ts --git cbcc844:rung-08-live/src
 *                                                              # compare a git tree with the manifest
 *
 * The manifest, tests/conformance/rung-8-src.sha256, lists every file of rung 8's src/ at cbcc844 with
 * the SHA-256 of its content, in `sha256sum` form. It was written from that commit with `--git`, not
 * from this working tree, so it is rung 8's and not a picture of whatever src/ holds now.
 *
 * Line endings are normalised before hashing (CRLF to LF), so a Windows checkout with core.autocrlf
 * compares equal; nothing else is. The check needs no git: a `git archive` extraction of rung 9 alone
 * proves itself. tests/conformance/src-unchanged.test.ts runs it in `pnpm check`.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT, readText, toPosix, walk } from "./lib/repo.ts";

export const MANIFEST = "tests/conformance/rung-8-src.sha256";

/** Folders under src/ that a build or an install writes, never source. The same as .gitignore's. */
const GENERATED = new Set(["node_modules", ".svelte-kit", "build", "dist"]);

/**
 * `pnpm generate:reader-course` copies the fixture courses and pdf.js's worker into the reader's
 * static folder; only its icons and the two Excalidraw pages are source (.gitignore says the same).
 */
function isGenerated(path: string): boolean {
  const reader = path.match(/^src\/apps\/reader\/static\/([^/]+)/);
  return reader !== null && !["icons", "excalidraw-editor.html", "excalidraw-viewer.html"].includes(reader[1]);
}

/** SHA-256 of a file's content with CRLF read as LF. */
export function contentHash(bytes: Buffer): string {
  const text = bytes.toString("latin1").replaceAll("\r\n", "\n");
  return createHash("sha256").update(Buffer.from(text, "latin1")).digest("hex");
}

export type Manifest = Map<string, string>;

export function parseManifest(text: string): Manifest {
  const entries = text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const match = line.match(/^([0-9a-f]{64}) {2}(.+)$/);
      if (!match) throw new Error(`not a manifest line: ${line}`);
      return [match[2], match[1]] as const;
    });
  return new Map(entries);
}

export function formatManifest(manifest: Manifest): string {
  return [...manifest].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([path, hash]) => `${hash}  ${path}\n`).join("");
}

/** Every source file under the rung's src/, hashed. */
export function hashWorkingTree(root: string = REPO_ROOT): Manifest {
  const files = walk(join(root, "src"), () => true, GENERATED)
    .map((path) => ({ path, file: toPosix(path, root) }))
    .filter(({ file }) => !isGenerated(file));
  return new Map(files.map(({ path, file }) => [file, contentHash(readFileSync(path))]));
}

/**
 * Every file of a git tree (`<commit>:<folder>`), hashed and named as if it were this rung's src/.
 * Files in dot-folders are left out, as the working-tree walk leaves them out.
 */
export function hashGitTree(treeish: string, cwd: string = REPO_ROOT): Manifest {
  const listing = execFileSync("git", ["ls-tree", "-r", "-z", "--full-tree", treeish], { cwd, maxBuffer: 64 * 1024 * 1024 }).toString("utf8");
  const manifest: Manifest = new Map();
  for (const entry of listing.split("\0").filter(Boolean)) {
    const [meta, path] = entry.split("\t");
    const [, type, object] = meta.split(" ");
    if (type !== "blob" || path.split("/").slice(0, -1).some((part) => part.startsWith("."))) continue;
    const file = `src/${path}`;
    if (isGenerated(file)) continue;
    manifest.set(file, contentHash(execFileSync("git", ["cat-file", "blob", object], { cwd, maxBuffer: 64 * 1024 * 1024 })));
  }
  return manifest;
}

/** Every difference between the manifest and what was hashed, sorted. Empty means src/ is rung 8's. */
export function srcDifferences(expected: Manifest, actual: Manifest): string[] {
  const findings: string[] = [];
  for (const [file, hash] of expected) {
    if (!actual.has(file)) findings.push(`missing: ${file}`);
    else if (actual.get(file) !== hash) findings.push(`changed: ${file}`);
  }
  for (const file of actual.keys()) if (!expected.has(file)) findings.push(`added: ${file}`);
  return findings.sort();
}

export function readManifest(root: string = REPO_ROOT): Manifest {
  return parseManifest(readText(join(root, MANIFEST)));
}

function main(argv: string[]) {
  const git = argv.indexOf("--git");
  const actual = git >= 0 ? hashGitTree(argv[git + 1]) : hashWorkingTree();
  if (argv.includes("--write")) {
    if (git < 0) throw new Error("the manifest is written from rung 8's commit: --write --git cbcc844:rung-08-live/src");
    process.stdout.write(formatManifest(actual));
    return;
  }
  const findings = srcDifferences(readManifest(), actual);
  for (const finding of findings) process.stdout.write(finding + "\n");
  if (findings.length > 0) {
    process.stdout.write(`src/ is not rung 8's: ${findings.length} difference(s) from ${MANIFEST}\n`);
    process.exit(1);
  }
  process.stdout.write(`src/ is rung 8's: ${actual.size} files match ${MANIFEST}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
