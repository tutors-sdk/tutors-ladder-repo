/**
 * Build once, ship that: the reader as a release carries it.
 *
 * Rungs 1 to 3 shipped what the CLI writes. From rung 4 the rung also has a reader, and a reader
 * is a build: Vite and SvelteKit turn the source into files, and those files are what a person
 * hosts. So the release builds it once, with the rung's own `pnpm build:reader`, checks that
 * build, and ships those bytes. Nothing is rebuilt after the check, so what was checked is what is
 * shipped.
 *
 * From rung 7 the reader is a server: `@sveltejs/adapter-node` writes `build/index.js`, which a
 * host starts with Node. The archive holds that `build/` folder and a `package.json` naming the
 * packages the server imports at run time, which the build leaves out (`serverPackage`): a host
 * installs them, then runs `node build/index.js`.
 *
 * Five things here:
 *
 *   buildReader      runs `pnpm build:reader` and returns the folder it wrote
 *   readerManifest   every file in the archive, with its size and SHA-256
 *   versionLeaks     the release version in a built page anywhere but the one marked place
 *   versionReaders   source files that read the version, other than the ones that may
 *   identityLeaks    the commit or the build date anywhere but the server's code (GET /version)
 *
 * The manifest is the idea of the mono-repo's `release/release-manifest.mjs` and
 * `release/static-reader-asset.mjs` (a reader as a release asset, a file that says what a release
 * carries, each part with its SHA-256), trimmed to one part and written new. The version and
 * identity rules are lifted from the mono-repo's `checks/build-identity.ts`: the version may
 * appear only inside an element marked `data-tutors-build="version"`, and the commit and build
 * date only in `GET /version`, so a comparison of two builds can mask exactly those. The mono-repo
 * checks this against a running server, and so does `pnpm release:verify` here
 * (tests/e2e/version.spec.ts); the pack reads the built files directly. In scripts and styles the
 * mono-repo allows the version, because the footer is compiled into one; a library bundled beside
 * it may carry the same digits for its own reasons. So for the scripts the rule is checked where
 * it is made, in the source: only the files in VERSION_READERS may use `APP_VERSION`.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { rungOf } from "./check.ts";
import type { ZipEntry } from "./zip.ts";

/** Where `pnpm build:reader` writes: adapter-node's `out` folder, in the reader app. */
export const READER_BUILD = path.join("src", "apps", "reader", "build");

/** The built reader, as one archive: `tutors-rung-04-reader-1.0.0.zip`. */
export const readerArchiveName = (name: string, version: string) => `tutors-rung-${rungOf(name)}-reader-${version}.zip`;
/** What is inside that archive: `tutors-rung-04-reader-1.0.0.manifest.json`. */
export const readerManifestName = (name: string, version: string) => `tutors-rung-${rungOf(name)}-reader-${version}.manifest.json`;

/**
 * Builds the reader with the rung's own script and returns the folder it wrote. Refuses a folder
 * that is not a Node server build: with no `index.js` and `handler.js` there is nothing for a host
 * to start. The commit and the date the build is made from are passed through to it (`GIT_SHA`
 * and `SOURCE_DATE_EPOCH`, read by @tutors/app-config); without them it answers `unknown`.
 */
export function buildReader(root: string, env: NodeJS.ProcessEnv = process.env): string {
  // One command string, not an argument list, so Windows finds pnpm.cmd without a shell warning.
  const run = spawnSync("pnpm build:reader", { cwd: root, encoding: "utf8", shell: true, env });
  if (run.status !== 0) throw new Error(`pnpm build:reader failed:\n${run.stdout}\n${run.stderr}`);
  const build = path.join(root, READER_BUILD);
  for (const file of ["index.js", "handler.js"]) {
    if (!fs.existsSync(path.join(build, file))) throw new Error(`${READER_BUILD} is not a server build: ${file} is missing`);
  }
  return build;
}

/** A package the server imports at run time, as a top-level `import … from "name"` in its chunks: not a Node builtin, not bundled. */
const RUNTIME_IMPORT = /^import\b[^;]*?from\s*["']([^"'./#][^"']*)["']/gm;
const packageOf = (specifier: string) => specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");

/**
 * The `package.json` a host installs the server's run-time packages from, for the server in
 * `build`. Each package is named at the version installed in this rung, found in the node_modules
 * of the workspace package that depends on it, so the same lockfile gives the same file. Its
 * version is 0.0.0, as every package's inside the rung is: the release version is the archive's
 * name and the manifest's, and the page's one marked place.
 */
export function serverPackage(root: string, build: string): string {
  const imported = new Set<string>();
  for (const entry of fs.readdirSync(build, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !/\.js$/.test(entry.name)) continue;
    for (const match of fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8").matchAll(RUNTIME_IMPORT)) {
      if (!match[1]!.startsWith("node:")) imported.add(packageOf(match[1]!));
    }
  }
  const homes = [path.join("src", "apps", "reader"), ...fs.globSync("src/**/package.json", { cwd: root, exclude: (file) => file.includes("node_modules") }).map((file) => path.dirname(file)).sort()];
  const dependencies: Record<string, string> = {};
  for (const name of [...imported].sort()) {
    const home = homes.find((dir) => fs.existsSync(path.join(root, dir, "node_modules", name, "package.json")));
    if (home === undefined) throw new Error(`the built server imports ${name}, and no package in src/ has it installed`);
    dependencies[name] = JSON.parse(fs.readFileSync(path.join(root, home, "node_modules", name, "package.json"), "utf8")).version;
  }
  const engines = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).engines;
  return `${JSON.stringify({ name: "tutors-reader-server", version: "0.0.0", private: true, type: "module", engines, scripts: { start: "node build/index.js" }, dependencies }, null, 2)}\n`;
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
 * The only source files that may know the release version: the CLI, which prints it; the shared
 * Vite configuration, which defines `APP_VERSION` from it, and the reader's declaration of that
 * name; the reader's server, which logs it at start; `GET /version`, which answers it; and the one
 * component that shows it.
 */
export const VERSION_READERS = [
  "src/apps/cli/main.ts",
  "src/apps/reader/src/app.d.ts",
  "src/apps/reader/src/hooks.server.ts",
  "src/apps/reader/src/routes/version/+server.ts",
  "src/platform/app-config/src/vite.js",
  "src/ui/navigation/src/footers/TutorsVersion.svelte"
];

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

/** One line for each source file that reads the version and is not one of those that may. */
export function versionReaderProblems(root: string): string[] {
  return versionReaders(root)
    .filter((file) => !VERSION_READERS.includes(file))
    .map((file) => `${file} reads the release version; only ${VERSION_READERS.join(", ")} may`);
}

/* ---------------- the commit and the build date, in one route ---------------- */

/**
 * The only source files that may know the commit and the date a build was made from: the shared
 * Vite configuration, whose build-identity.js reads them from the build's environment and whose
 * vite.js writes them into the build; the reader's declaration of the names it gives them; and
 * `GET /version`, which answers them. Lifted from the rule in the
 * mono-repo's `checks/build-identity.ts`.
 */
export const IDENTITY_READERS = ["src/apps/reader/src/app.d.ts", "src/apps/reader/src/routes/version/+server.ts", "src/platform/app-config/src/build-identity.js", "src/platform/app-config/src/vite.js"];

/** The names the commit and the date go by: in the build's environment, and in the code once the build has written them in. */
const IDENTITY_NAMES = /\b(BUILD_REVISION|BUILD_DATE|GIT_SHA|SOURCE_DATE_EPOCH)\b/;

/** Every source file under `root`'s src/ that names the commit or the build date, as a path from `root`. */
export function identityReaders(root: string): string[] {
  const found: string[] = [];
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!NOT_SOURCE.has(entry.name)) visit(full);
      } else if (/\.(ts|js|svelte|html)$/.test(entry.name) && IDENTITY_NAMES.test(fs.readFileSync(full, "utf8"))) {
        found.push(path.relative(root, full).split(path.sep).join("/"));
      }
    }
  };
  visit(path.join(root, "src"));
  return found.sort();
}

/** One line for each source file that names the commit or the build date and is not one of those that may. */
export function identityReaderProblems(root: string): string[] {
  return identityReaders(root)
    .filter((file) => !IDENTITY_READERS.includes(file))
    .map((file) => `${file} names the commit or the build date; only GET /version may answer them (${IDENTITY_READERS.join(", ")})`);
}

/** The commit and the date a build was given. */
export interface BuildIdentity {
  revision: string;
  built: string;
}

/**
 * Every file of a built server that carries the commit or the build date where it should not;
 * empty when there is none. They may be only in the server's own code (`build/server/`), which no
 * browser is sent, and they must be there, or GET /version is not answering them. `unknown`, and
 * anything shorter than eight characters, is not searched for: it is in plenty of files by chance.
 */
export function identityLeaks(entries: readonly ZipEntry[], identity: BuildIdentity): string[] {
  const values = [identity.revision, identity.built].filter((value) => value.length >= 8 && value !== "unknown");
  const problems: string[] = [];
  for (const value of values) {
    const holders = entries.filter(({ name }) => TEXT.test(name) || /\.map$/.test(name)).filter(({ data }) => data.includes(value));
    for (const { name } of holders.filter(({ name }) => !/(^|\/)build\/server\//.test(name))) problems.push(`${name} carries "${value}"; only GET /version may answer it`);
    if (!holders.some(({ name }) => /(^|\/)build\/server\//.test(name))) problems.push(`"${value}" is not in the server's code, so GET /version does not answer it`);
  }
  return problems;
}
