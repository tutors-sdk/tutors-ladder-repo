/**
 * The rung's own version and changelog, which sit beside the product's.
 *
 * Every other rung keeps its version in the root package.json. Here that file holds the mono-repo's
 * product version (18.1.0), and the mono-repo's tests read it, so the rung's version is in version.txt
 * and its changelog in LADDER-CHANGELOG.md. release-please writes both in the release pull request
 * (release type "simple"); package.json and CHANGELOG.md stay the product's.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const VERSION_FILE = "version.txt";
export const CHANGELOG_FILE = "LADDER-CHANGELOG.md";

/** X.Y.Z with no leading zeros. A rung makes no pre-releases. */
export const RELEASE_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/**
 * A level-2 heading that names a version: `## [1.0.0] - 2026-12-22`, `## 1.0.0 (2026-12-22)` or
 * `## [1.1.0](compare-url) (2026-12-22)`. release-please writes the last two.
 */
const VERSION_HEADING = /^## \[?(\d+\.\d+\.\d+)\]?(?:\([^)]*\))?(?:\s|$)/;

const headingVersion = (line: string) => VERSION_HEADING.exec(line)?.[1];

/** Every version the changelog has a section for, newest first, as the file lists them. */
export function versionsIn(changelog: string): string[] {
  return changelog.split(/\r?\n/).flatMap((line) => headingVersion(line) ?? []);
}

/** The body of a version's section without its heading, trimmed; undefined when there is no section. */
export function sectionFor(changelog: string, version: string): string | undefined {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => headingVersion(line) === version);
  if (start < 0) return undefined;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
}

/** The tag a release of the rung gets. It cannot be mistaken for the product's vX.Y.Z. */
export const tagOf = (version: string) => `rung-10-v${version}`;

const readIfThere = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : undefined);

/** The rung's version and changelog as they are on disk; undefined for a file that is missing. */
export function readRelease(root: string) {
  return {
    version: readIfThere(join(root, VERSION_FILE))?.trim(),
    changelog: readIfThere(join(root, CHANGELOG_FILE)),
    private: JSON.parse(readFileSync(join(root, "package.json"), "utf8")).private === true
  };
}

export type Release = ReturnType<typeof readRelease>;
