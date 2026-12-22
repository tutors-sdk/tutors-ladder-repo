/**
 * Writes what a release of this rung carries into release-artefacts/.
 *
 *     pnpm release:pack
 *
 *     release-artefacts/
 *       tutors-rung-09-site-1.0.0.zip              the demo course, built by this rung's own `tutors website`
 *       tutors-json.schema.json                    the contract: what a tutors.json from this release may hold
 *       tutors-rung-09-live-1.0.0.zip              Tutors Live's server, built once by `pnpm build:live`
 *       tutors-rung-09-reader-1.0.0.zip            the reader's server, built once by `pnpm build:reader`
 *       tutors-rung-09-1.0.0.manifest.json         both archives, each with every file in it, its size and SHA-256
 *       tutors-rung-09-evidence-1.0.0.json         what the checks measured, against the floors (evidence.ts)
 *       release-notes.md                           the changelog's section for the version, for the GitHub release
 *       SHA256SUMS                                 a checksum for every artefact, as `sha256sum` writes them
 *
 * Every artefact is reproducible: packing the same commit twice gives the same bytes, so the
 * same SHA256SUMS. That is what makes a checksum worth publishing. It says "this is what that
 * commit builds", and anyone can build it again and compare.
 *
 * The site is built by running the rung's CLI in a copy of the fixture, exactly as an author
 * runs it, rather than by importing the generator: what is released is what the program makes.
 * Each app is built the same way, by the rung's own script, once; its archive and its part of the
 * manifest are made from that one build, after it is checked (reader.ts). From rung 7 the reader is
 * a server, and from rung 8 so is Tutors Live; each build is given the commit and the date it is
 * made from, for GET /version:
 * `GIT_SHA` and `SOURCE_DATE_EPOCH` from this process's environment, or `unknown` without them.
 * From rung 9 the evidence of the checks is packed too, gathered from the reports `pnpm check` and
 * `pnpm check:deep` wrote and from the builds just made; without those reports there is no release
 * (`pnpm release:pack --without-deep` packs a trial, marked incomplete).
 * The folder is git-ignored and holds plain files only. `release:check` decides whether to
 * release; this only packs. It does not touch reports/released/: that is `release:record`'s.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { sectionFor } from "./changelog.ts";
import { ROOT, rungOf } from "./check.ts";
import { SCHEMA_FILE } from "./contract.ts";
import { evidence, evidenceName, missingReports } from "./evidence.ts";
import { buildIdentity } from "@tutors/app-config/build-identity";
import { appArchiveName, APPS, buildApp, identityLeaks, identityReaderProblems, type Part, releaseManifest, releaseManifestName, serverPackage, versionLeaks, versionReaderProblems } from "./reader.ts";
import { zip, type ZipEntry } from "./zip.ts";

export const OUT = path.join(ROOT, "release-artefacts");
export const NOTES = "release-notes.md";
export const SUMS = "SHA256SUMS";

/** The demo course's site, as one archive: `tutors-rung-01-site-1.0.0.zip`. */
export const siteArchiveName = (name: string, version: string) => `tutors-rung-${rungOf(name)}-site-${version}.zip`;

/** The notes of the GitHub release: the version's changelog section, without its heading. */
export function releaseNotes(changelog: string, version: string): string {
  const section = sectionFor(changelog, version);
  if (!section) throw new Error(`CHANGELOG.md has no notes for ${version}; run pnpm release:check`);
  return `${section}\n`;
}

/** `sha256sum` output for every file in `dir` but the sums and the notes: sorted, LF. */
export function sha256sums(dir: string): string {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== SUMS && entry.name !== NOTES)
    .map((entry) => entry.name)
    .sort()
    .map((name) => `${createHash("sha256").update(fs.readFileSync(path.join(dir, name))).digest("hex")}  ${name}\n`)
    .join("");
}

/** Every file under `dir`, named by its path below `dir` with forward slashes and `prefix` in front. */
export function entriesUnder(dir: string, prefix: string): ZipEntry[] {
  return fs
    .readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const full = path.join(entry.parentPath, entry.name);
      return { name: `${prefix}/${path.relative(dir, full).split(path.sep).join("/")}`, data: fs.readFileSync(full) };
    });
}

/**
 * Builds `course` (a folder under tests/fixtures) with this rung's `tutors website` and returns
 * the html/ folder it wrote. The copy keeps the fixture's folder name, because the course's id
 * is its folder's name.
 */
export function buildSite(root: string, course = "demo-course"): string {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "release-")), course);
  fs.cpSync(path.join(root, "tests", "fixtures", course), dir, { recursive: true });
  const run = spawnSync(process.execPath, [path.join(root, "src", "apps", "cli", "main.ts"), "website"], { cwd: dir, encoding: "utf8" });
  if (run.status !== 0) throw new Error(`tutors website failed on ${course}:\n${run.stderr}`);
  return path.join(dir, "html");
}

/**
 * Writes the artefacts of `name` at `version` into `out`, replacing what was there, and their
 * SHA256SUMS. Returns the artefacts' names. Reads nothing but the rung's code and fixtures, so
 * a test can pack whatever state the changelog is in.
 */
export function packArtefacts(root: string, out: string, name: string, version: string): string[] {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const archive = siteArchiveName(name, version);
  const site = buildSite(root);
  try {
    fs.writeFileSync(path.join(out, archive), zip(entriesUnder(site, archive.replace(/\.zip$/, ""))));
  } finally {
    fs.rmSync(path.dirname(path.dirname(site)), { recursive: true, force: true });
  }

  // The schema is published as it is committed, so a reader in another language can validate against it.
  const schema = path.basename(SCHEMA_FILE);
  fs.copyFileSync(path.join(root, SCHEMA_FILE), path.join(out, schema));

  // Build once, ship that: each archive and its part of the manifest are made from the one build that was checked.
  const sources = [...versionReaderProblems(root), ...identityReaderProblems(root)];
  if (sources.length > 0) throw new Error(`the source does not keep the version and the build identity each in one place:\n  ${sources.join("\n  ")}`);
  const parts: Part[] = [];
  for (const app of APPS) {
    const asset = appArchiveName(name, app, version);
    const top = asset.replace(/\.zip$/, "");
    const build = buildApp(root, app);
    const entries = [...entriesUnder(build, `${top}/build`), { name: `${top}/package.json`, data: Buffer.from(serverPackage(root, build, app)) }];
    const leaks = [...versionLeaks(entries, version), ...identityLeaks(entries, buildIdentity(process.env))];
    if (leaks.length > 0) throw new Error(`the built ${app} does not keep its version and its build identity each in one place:\n  ${leaks.join("\n  ")}`);
    const data = zip(entries);
    fs.writeFileSync(path.join(out, asset), data);
    parts.push({ name: app, asset, data, entries });
  }
  const manifest = releaseManifestName(name, version);
  const node = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).engines?.node ?? "";
  fs.writeFileSync(path.join(out, manifest), releaseManifest(version, node, parts));

  fs.writeFileSync(path.join(out, SUMS), sha256sums(out));
  return [archive, schema, ...parts.map((part) => part.asset), manifest];
}

/**
 * Packs the rung at `root` into `out`: its artefacts, the evidence of its checks, their sums and the
 * release notes. `withoutDeep` packs without check:deep's reports, and the evidence says so.
 */
export function pack(root: string = ROOT, out: string = OUT, { withoutDeep = false } = {}): string[] {
  const { name, version } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  // Read first, so a version the changelog does not describe, or a missing report, stops the pack before it starts.
  const notes = releaseNotes(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8"), version);
  missingReports(root, { withoutDeep });
  const artefacts = packArtefacts(root, out, name, version);
  // After the builds, so the bundle sizes are those of what was shipped.
  const gathered = evidence(root, version, { withoutDeep });
  if (gathered.failures.length > 0) {
    fs.rmSync(out, { recursive: true, force: true });
    throw new Error(`the checks' evidence does not hold, so this is not released:\n  ${gathered.failures.join("\n  ")}`);
  }
  const evidenceFile = evidenceName(name, version);
  fs.writeFileSync(path.join(out, evidenceFile), gathered.text);
  fs.writeFileSync(path.join(out, SUMS), sha256sums(out));
  fs.writeFileSync(path.join(out, NOTES), notes);
  return [...artefacts, evidenceFile];
}

if (/[\\/]release[\\/]pack\.ts$/.test(process.argv[1] ?? "")) {
  try {
    const artefacts = pack(ROOT, OUT, { withoutDeep: process.argv.includes("--without-deep") });
    process.stdout.write(`release:pack: wrote ${[...artefacts, NOTES, SUMS].join(", ")} to ${path.relative(process.cwd(), OUT)}\n`);
  } catch (error) {
    process.stderr.write(`release:pack: ${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
