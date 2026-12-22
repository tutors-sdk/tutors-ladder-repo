/**
 * Reads CHANGELOG.md: the section a version has, and the versions it lists.
 *
 * The file is in the Keep a Changelog form (https://keepachangelog.com): a `## [Unreleased]`
 * section on top, then one `## [X.Y.Z] - YYYY-MM-DD` section per release, newest first. From
 * rung 8 release-please writes the file instead, and its headings look different:
 * `## [X.Y.Z](compare-url) (YYYY-MM-DD)`, or `## X.Y.Z (YYYY-MM-DD)` with no link. All three
 * are read the same way, so the scripts do not change when the writer does.
 *
 * Only `## ` headings start a section. `### Added`, `### Fixed` and the like sit inside one.
 */

/** A level-2 heading that names a version, in any of the three forms above. */
const VERSION_HEADING = /^##\s+\[?v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]?(?:\([^)]*\))?(?:\s|$)/;
/** A section ends at the next `## ` heading, or at the link definitions some changelogs end with. */
const SECTION_END = /^(##\s|\[[^\]]+\]:\s)/;

/** Every version CHANGELOG.md has a section for, in the order they appear (newest first). */
export function versionsIn(changelog: string): string[] {
  return changelog
    .split(/\r?\n/)
    .map((line) => VERSION_HEADING.exec(line)?.[1])
    .filter((version): version is string => version !== undefined);
}

/**
 * The body of `version`'s section, without its heading and trimmed, or undefined when the
 * changelog has no section for that version. An empty string means the heading is there with
 * nothing under it.
 */
export function sectionFor(changelog: string, version: string): string | undefined {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => VERSION_HEADING.exec(line)?.[1] === version);
  if (start < 0) return undefined;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => SECTION_END.test(line));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
}
