/**
 * Build once, ship that: the reader as a release carries it.
 *
 * Rungs 1 to 3 shipped what the CLI writes. From rung 4 the rung also has a reader, and a reader
 * is a build: Vite and SvelteKit turn the source into a folder of pages, scripts and styles, and
 * that folder is what a person hosts. So the release builds it once, with the rung's own
 * `pnpm build:reader`, checks that build, and ships those bytes. Nothing is rebuilt after the
 * check, so what was checked is what is shipped.
 *
 * Four things here:
 *
 *   buildReader      runs `pnpm build:reader` and returns the folder it wrote
 *   readerManifest   every file in the build, with its size and SHA-256
 *   versionLeaks     the release version in a built page anywhere but the one marked place
 *   versionReaders   source files that read the version, other than the three that may
 *
 * The manifest is the idea of the mono-repo's `release/release-manifest.mjs` and
 * `release/static-reader-asset.mjs` (a static reader as a release asset, a file that says what
 * a release carries, each part with its SHA-256), trimmed to one part and written new. The
 * version rule is lifted from the mono-repo's `checks/build-identity.ts`: the version may appear
 * only inside an element marked `data-tutors-build="version"`, so a comparison of two builds can
 * mask exactly that. The mono-repo checks this against a running server; a static build has no
 * server, so here the files are read directly. In scripts and styles the mono-repo allows the
 * version, because the footer is compiled into one; a library bundled beside it may carry the
 * same digits for its own reasons (from rung 5 one lists a dependency of its own at
 * `^1.0.0`). So for the scripts the rule is checked where it is made, in the source: only one
 * component may use `APP_VERSION`.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { rungOf } from "./check.ts";
import type { ZipEntry } from "./zip.ts";

/** Where `pnpm build:reader` writes: adapter-static's `pages` folder, in the reader app. */
export const READER_BUILD = path.join("src", "apps", "reader", "build");

/** The built reader, as one archive: `tutors-rung-04-reader-1.0.0.zip`. */
export const readerArchiveName = (name: string, version: string) => `tutors-rung-${rungOf(name)}-reader-${version}.zip`;
/** What is inside that archive: `tutors-rung-04-reader-1.0.0.manifest.json`. */
export const readerManifestName = (name: string, version: string) => `tutors-rung-${rungOf(name)}-reader-${version}.manifest.json`;

/**
 * Builds the reader with the rung's own script and returns the folder it wrote. Refuses a folder
 * that is not a single-page app build: with no 200.html there is nothing for a host to answer an
 * unknown path with (the same refusal as the mono-repo's static-reader-asset.mjs).
 */
export function buildReader(root: string): string {
  // One command string, not an argument list, so Windows finds pnpm.cmd without a shell warning.
  const run = spawnSync("pnpm build:reader", { cwd: root, encoding: "utf8", shell: true });
  if (run.status !== 0) throw new Error(`pnpm build:reader failed:\n${run.stdout}\n${run.stderr}`);
  const build = path.join(root, READER_BUILD);
  if (!fs.existsSync(path.join(build, "200.html"))) throw new Error(`${READER_BUILD} is not a reader build: 200.html is missing`);
  return build;
}

/** One file in the build, as the manifest lists it. */
export interface BuiltFile {
  path: string;
  size: number;
  sha256: string;
}

/** Every file of `entries`, sorted by path as the archive sorts them, with its size and SHA-256. */
export function builtFiles(entries: readonly ZipEntry[]): BuiltFile[] {
  return [...entries]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map(({ name, data }) => ({ path: name, size: data.length, sha256: createHash("sha256").update(data).digest("hex") }));
}

/** The manifest of the reader's archive: what it is, the version it was built as, and every file in it. */
export function readerManifest(archive: string, version: string, entries: readonly ZipEntry[]): string {
  return `${JSON.stringify({ archive, version, files: builtFiles(entries) }, null, 2)}\n`;
}

/* ---------------- the version, in one place ---------------- */

/** Elements that carry the version on purpose. Lifted from build-identity.ts. */
const VERSION_MARKER = /<(\w+)\b[^>]*\bdata-tutors-build="version"[^>]*>[\s\S]*?<\/\1>/g;
const MARKED = 'data-tutors-build="version"';

/** `body` with the elements that carry the version on purpose cut out. Lifted from build-identity.ts. */
function outsideMarkers(body: string): string {
  let out = "";
  let last = 0;
  for (const marked of body.matchAll(VERSION_MARKER)) {
    out += body.slice(last, marked.index);
    last = marked.index + marked[0].length;
  }
  return out + body.slice(last);
}

/** A version number is only itself when it is not part of a longer one (`11.0.0`, `1.0.0.1`). Lifted from build-identity.ts. */
const versionPattern = (version: string, flags = ""): RegExp => new RegExp(`(?<![\\d.])${version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d.])`, flags);

/** Scripts and styles: compiled code, where the footer's markup is a string and the version a value beside it. */
const COMPILED = /\.(m?js|css)$/;
/** Files read as text. Images, PDFs and archives are a course's content, not the build's words. */
const TEXT = /\.(html?|m?js|css|json|txt|ya?ml|svg|xml|webmanifest|md)$/;

/**
 * Every place in a built reader the release version appears where it should not; empty when
 * there is none.
 *
 * A page or any other text file may carry the version only inside an element marked
 * `data-tutors-build="version"`. With server rendering off the pages are an empty shell and the
 * footer is compiled into a script, so the version must be in the script that holds the marked
 * element; a build without it is refused too. Other scripts and styles are not read for it, as
 * in the mono-repo: `versionReaders` holds the source instead.
 */
export function versionLeaks(entries: readonly ZipEntry[], version: string): string[] {
  const problems: string[] = [];
  let shown = false;
  for (const { name, data } of [...entries].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (!TEXT.test(name)) continue;
    const text = data.toString("utf8");
    if (COMPILED.test(name)) shown ||= text.includes(MARKED) && versionPattern(version).test(text);
    else if (versionPattern(version).test(outsideMarkers(text))) problems.push(`${name} carries the release version ${version} outside ${MARKED}`);
  }
  if (!shown) problems.push(`the release version ${version} is not in the script that renders ${MARKED}`);
  return problems;
}

/* ---------------- who may read the version ---------------- */

/**
 * The only source files that may know the release version: the CLI, which prints it; the
 * reader's build configuration, which defines `APP_VERSION` from it; and the one component that
 * shows it.
 */
export const VERSION_READERS = ["src/apps/cli/main.ts", "src/apps/reader/vite.config.ts", "src/ui/navigation/src/footers/TutorsVersion.svelte"];

/** Folders under src/ that are output or installed, not source. */
const NOT_SOURCE = new Set(["node_modules", ".svelte-kit", "build", "static"]);

/** Every source file under `root`'s src/ that uses `APP_VERSION` or imports the root package.json, as a path from `root`. */
export function versionReaders(root: string): string[] {
  const rootManifest = path.join(root, "package.json");
  const found: string[] = [];
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!NOT_SOURCE.has(entry.name)) visit(full);
      } else if (/\.(ts|js|svelte|html)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf8");
        const manifests = [...text.matchAll(/["']((?:\.\.\/)+package\.json)["']/g)].map((match) => path.resolve(dir, match[1]!));
        if (text.includes("APP_VERSION") || manifests.includes(rootManifest)) found.push(path.relative(root, full).split(path.sep).join("/"));
      }
    }
  };
  visit(path.join(root, "src"));
  return found.sort();
}

/** One line for each source file that reads the version and is not one of the three that may. */
export function versionReaderProblems(root: string): string[] {
  return versionReaders(root)
    .filter((file) => !VERSION_READERS.includes(file))
    .map((file) => `${file} reads the release version; only ${VERSION_READERS.join(", ")} may`);
}
