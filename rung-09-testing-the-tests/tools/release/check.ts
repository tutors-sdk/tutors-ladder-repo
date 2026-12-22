/**
 * Is this rung fit to release, as the version it says it is?
 *
 *     pnpm release:check        # pnpm check, then this
 *
 * `pnpm check` asks whether the code is sound. This asks whether a release of it would be
 * honest: that the version is one a person can reason about, that the changelog says what the
 * version holds, that the licence the package claims is there, that the package cannot be
 * published by accident, and that the version's bump is big enough for what changed in the
 * contract since the last release (contract.ts), that the tests a release depends on are
 * still there and pass (gates.ts), that the environment contract, the code and `.env.example`
 * agree (environment.ts), that every Realtime event the code sends or listens for is one the
 * contract names (realtime.ts), and, from rung 9, that no floor or budget is looser than the last
 * release's (floors.ts). Each failure is one line, so a release that is refused says exactly why.
 *
 * It does not run `pnpm check:deep`: mutation testing and the bundle budget take a quarter of an
 * hour, so they gate the release rather than each pull request. The release workflow runs
 * `check:deep` after this and before `release:pack`, and `release:pack` refuses to pack without
 * the reports `check:deep` writes (evidence.ts).
 *
 * From rung 8 release-please writes the version and the changelog section, in its release pull
 * request, so on `main` between releases the changelog has no section for the version and this
 * says so. That is expected: it is the release pull request that is ready, not `main`.
 *
 * It needs no network, no Docker, no account and no git. Whether the tag is new is the release
 * workflow's question: it asks the repository itself, just before it tags.
 *
 * The checks are a pure function of what was read (`releaseProblems`), so the tests can hand it
 * a made-up package and changelog instead of editing real files.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { sectionFor, versionsIn } from "./changelog.ts";
import { contractProblems } from "./contract.ts";
import { environmentProblems } from "./environment.ts";
import { floorProblems } from "./floors.ts";
import { gateProblems, runGates } from "./gates.ts";
import { realtimeProblems } from "./realtime.ts";

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** What a release is checked against, read from the rung's root. */
export interface Release {
  /** package.json's name, `tutors-rung-<n>`: the rung's number comes from here. */
  name: string;
  version: string;
  private: boolean;
  license: string;
  /** CHANGELOG.md, or undefined when there is none. */
  changelog: string | undefined;
  /** LICENSE, or undefined when there is none. */
  licence: string | undefined;
}

/** A release version: X.Y.Z, with no leading zeros. Pre-releases are not made from a rung. */
const RELEASE_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** The rung's number, two digits, from a package name such as `tutors-rung-3`. */
export function rungOf(name: string): string {
  const match = /^tutors-rung-(\d+)$/.exec(name);
  if (!match) throw new Error(`package.json's name is "${name}", not tutors-rung-<number>`);
  return match[1]!.padStart(2, "0");
}

/** The tag a release of this rung at this version gets: `rung-03-v1.0.0`. */
export function tagOf(name: string, version: string): string {
  return `rung-${rungOf(name)}-v${version}`;
}

/** Every reason the rung cannot be released as it stands; empty when it can. */
export function releaseProblems(release: Release): string[] {
  const problems: string[] = [];
  const { version } = release;

  if (!RELEASE_VERSION.test(version)) problems.push(`package.json's version "${version}" is not a release version X.Y.Z`);

  if (release.changelog === undefined) problems.push("CHANGELOG.md is missing");
  else {
    const section = sectionFor(release.changelog, version);
    const newest = versionsIn(release.changelog)[0];
    if (section === undefined)
      problems.push(
        /^##\s+\[?Unreleased\]?/im.test(release.changelog)
          ? `CHANGELOG.md has no section for ${version}; move the Unreleased entries under "## [${version}] - <date>"`
          : `CHANGELOG.md has no section for ${version}; release-please writes it in the release pull request (docs/releasing.md)`
      );
    else if (section === "") problems.push(`CHANGELOG.md's section for ${version} is empty; say what the release holds`);
    if (newest !== undefined && newest !== version) problems.push(`CHANGELOG.md's newest section is ${newest}, but package.json says ${version}`);
  }

  if (release.licence === undefined) problems.push("LICENSE is missing");
  else if (!release.licence.includes(release.license)) problems.push(`LICENSE is not the ${release.license} licence that package.json names`);

  if (!release.private) problems.push('package.json must say "private": true; a rung is released on GitHub, never to a registry');

  return problems;
}

const readIfThere = (file: string) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined);

/** Everything `releaseProblems` needs, read from the rung at `root`. */
export function readRelease(root: string = ROOT): Release {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  return {
    name: manifest.name,
    version: manifest.version,
    private: manifest.private === true,
    license: manifest.license,
    changelog: readIfThere(path.join(root, "CHANGELOG.md")),
    licence: readIfThere(path.join(root, "LICENSE"))
  };
}

if (/[\\/]release[\\/]check\.ts$/.test(process.argv[1] ?? "")) {
  const release = readRelease();
  const problems = [...releaseProblems(release), ...contractProblems(ROOT, release.version), ...environmentProblems(ROOT), ...realtimeProblems(ROOT), ...floorProblems(ROOT), ...gateProblems(runGates(ROOT))];
  for (const problem of problems) process.stderr.write(`release:check: ${problem}\n`);
  if (problems.length > 0) process.exitCode = 1;
  else process.stdout.write(`release:check: ${tagOf(release.name, release.version)} is ready to release\n`);
}
