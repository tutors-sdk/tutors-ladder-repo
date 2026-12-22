/**
 * Writes what a release of the rung carries into release-artefacts/, which git ignores.
 *
 *   pnpm release:pack                 # after pnpm release:check and pnpm check:deep
 *   pnpm release:pack --without-deep  # a trial: no mutation report, and the evidence says so
 *
 *   tutors-rung-10-reader-1.0.0.tar.gz        the reader as static files, built here in anonymous mode
 *   tutors-rung-10-1.0.0.manifest.json        the version, commit and product version, and every file in the archive
 *   tutors-rung-10-evidence-1.0.0.json        what the checks measured, against the floors (evidence.ts)
 *   SHA256SUMS                                a checksum for each of the three
 *   release-notes.md                          the changelog's section, for the GitHub release
 *
 * The archive and the manifest are made by the mono-repo's own release code, tools/scripts/release/, and the
 * build is the one its static-reader-release.yml makes. That code names things for the product (18.1.0); this
 * renames the archive for the rung and records both versions.
 *
 * One commit gives the same bytes each time: the build is named after the commit rather than the time, the
 * environment comes from .env.example rather than a local .env, and the archive holds no dates or owners.
 * Containers are the product's release, not the rung's, and are not built.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { byCodeUnit } from "../scripts/lib/order.mjs";
import { releaseManifest } from "../scripts/release/release-manifest.mjs";
import { pack as packStaticReader, verify } from "../scripts/release/static-reader-asset.mjs";
import { REPO_ROOT } from "../scripts/checks/lib/repo.ts";
import { evidence, missingReports } from "./evidence.ts";
import { CHANGELOG_FILE, readRelease, RELEASE_VERSION, sectionFor, tagOf, VERSION_FILE, type Release } from "./version.ts";

export const SUMS = "SHA256SUMS";
export const NOTES = "release-notes.md";
const OUT = join(REPO_ROOT, "release-artefacts");
const READER = join(REPO_ROOT, "src/apps/reader");

const sha256 = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));

/** The version to pack and its release notes. Throws when the changelog does not describe the version. */
export function describedRelease({ version, changelog }: Release): { version: string; notes: string } {
  if (version === undefined || !RELEASE_VERSION.test(version)) throw new Error(`${VERSION_FILE} does not hold a release version X.Y.Z; run pnpm release:check`);
  const section = sectionFor(changelog ?? "", version);
  if (!section) throw new Error(`${CHANGELOG_FILE} has no notes for ${version}; run pnpm release:check`);
  return { version, notes: `${section}\n` };
}

/** The mono-repo's archive needs GNU tar's --sort and --mtime. `versionText` is what `tar --version` prints. */
export function requireGnuTar(platform: string, versionText: string): void {
  if (platform !== "win32" && versionText.includes("GNU tar")) return;
  throw new Error("release:pack needs GNU tar, which makes the archive the same bytes every time; run it on Linux or in WSL");
}

/** Every file under `dir`: its path with forward slashes, its size and its SHA-256, sorted by path. */
export function filesIn(dir: string) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const full = join(entry.parentPath, entry.name);
      return { path: relative(dir, full).split(sep).join("/"), bytes: readFileSync(full).length, sha256: sha256(full) };
    })
    .sort((a, b) => byCodeUnit(a.path, b.path));
}

/** `sha256sum` output for every file in `dir` but the sums and the notes, sorted by name. */
export function sha256sums(dir: string): string {
  return readdirSync(dir)
    .filter((name) => name !== SUMS && name !== NOTES)
    .sort(byCodeUnit)
    .map((name) => `${sha256(join(dir, name))}  ${name}\n`)
    .join("");
}

/**
 * The commit being packed and its date. The release workflow gives them as GIT_SHA and SOURCE_DATE_EPOCH;
 * without both, git is asked, and gives the same answer for the same commit. A rung with uncommitted changes
 * is then packed as `<commit>-dirty`, so a trial never claims to be the commit.
 */
function buildIdentity(): { GIT_SHA: string; BUILD_DATE: string } {
  const { GIT_SHA, SOURCE_DATE_EPOCH } = process.env;
  const date = (epoch: string) => new Date(Number(epoch) * 1000).toISOString();
  if (GIT_SHA && SOURCE_DATE_EPOCH) return { GIT_SHA, BUILD_DATE: date(SOURCE_DATE_EPOCH) };
  const git = (...args: string[]) => execFileSync("git", args, { cwd: REPO_ROOT, encoding: "utf8" }).trim();
  const dirty = git("status", "--porcelain", "--", ".") !== "";
  return { GIT_SHA: `${git("rev-parse", "HEAD")}${dirty ? "-dirty" : ""}`, BUILD_DATE: date(git("log", "-1", "--format=%ct")) };
}

/** Builds the reader as static files, as the mono-repo's static-reader-release.yml does. */
function buildStaticReader(identity: ReturnType<typeof buildIdentity>): string {
  // A variable set here wins over the same one in a .env file, so a developer's own .env stays out of the build.
  const example = parseEnv(readFileSync(join(REPO_ROOT, ".env.example"), "utf8"));
  const env = { ...process.env, ...example, ...identity, SVELTEKIT_ADAPTER: "static", PUBLIC_ANON_MODE: "TRUE" };
  const build = spawnSync("pnpm", ["--filter", "tutors-reader...", "build"], { cwd: REPO_ROOT, env, stdio: "inherit" });
  if (build.status !== 0) throw new Error("the static reader did not build");
  return join(READER, "build");
}

/** Packs a static reader build with the mono-repo's code, checks it, and puts it in `out` under the rung's name. */
export function packReader(build: string, productVersion: string, version: string, out: string): string {
  const work = mkdtempSync(join(tmpdir(), "rung-10-reader-"));
  try {
    const packed = packStaticReader(build, productVersion, work);
    const problems = verify(work);
    if (problems.length > 0) throw new Error(problems.join("\n"));
    const name = `tutors-rung-10-reader-${version}.tar.gz`;
    copyFileSync(join(work, packed), join(out, name));
    return name;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * The mono-repo's release manifest for what `out` holds, with the rung's version beside the product's and every
 * file in the reader's archive. The mono-repo reads the product version, and whether it is a candidate, from a
 * vX.Y.Z tag; the rung's tag is neither, so both are set here.
 */
export function rungManifest(out: string, build: string, version: string, productVersion: string, commit: string) {
  const manifest = releaseManifest({
    tag: tagOf(version),
    commit,
    repository: process.env.GITHUB_REPOSITORY ?? "tutors-sdk/tutors-ladder-repo",
    program: readJson(join(REPO_ROOT, "src/apps/cli/npm/tutors/package.json")).version,
    node: readFileSync(join(REPO_ROOT, ".nvmrc"), "utf8").trim(),
    sums: { [SUMS]: sha256sums(out) },
    assets: [...readdirSync(out), SUMS],
    targets: {}
  });
  return { rung: 10, version, ...manifest, tutors: productVersion, prerelease: false, readerFiles: filesIn(build) };
}

function pack(withoutDeep: boolean): string[] {
  // Every refusal that needs no build comes first.
  const { version, notes } = describedRelease(readRelease(REPO_ROOT));
  missingReports(REPO_ROOT, withoutDeep);
  requireGnuTar(process.platform, spawnSync("tar", ["--version"], { encoding: "utf8" }).stdout ?? "");

  const productVersion: string = readJson(join(READER, "package.json")).version;
  const identity = buildIdentity();
  rmSync(OUT, { recursive: true, force: true });
  const build = buildStaticReader(identity);
  const { text, findings } = evidence(REPO_ROOT, version, build, withoutDeep);
  if (findings.length > 0) throw new Error(`the evidence does not hold, so this is not released:\n  ${findings.join("\n  ")}`);

  mkdirSync(OUT, { recursive: true });
  packReader(build, productVersion, version, OUT);
  writeFileSync(join(OUT, `tutors-rung-10-evidence-${version}.json`), text);
  const manifest = rungManifest(OUT, build, version, productVersion, identity.GIT_SHA);
  writeFileSync(join(OUT, `tutors-rung-10-${version}.manifest.json`), `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(join(OUT, SUMS), sha256sums(OUT));
  writeFileSync(join(OUT, NOTES), notes);
  return readdirSync(OUT);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.stdout.write(`release:pack: wrote ${pack(process.argv.includes("--without-deep")).join(", ")} to ${relative(REPO_ROOT, OUT)}/\n`);
  } catch (error) {
    // Nothing half-made is left for a workflow to attach.
    if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
    process.stderr.write(`release:pack: ${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
