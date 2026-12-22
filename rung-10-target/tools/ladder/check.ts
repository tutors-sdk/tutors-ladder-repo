/**
 * Is this rung fit to release, as the version it says it is?
 *
 *   pnpm release:check        # pnpm check, then this
 *
 * `pnpm check` asks whether the code is sound. This asks whether a release of it would be honest: the
 * version is X.Y.Z, and the rung's changelog says what that version holds. It reads three files and
 * nothing else: no network, no git, no tags. Whether the tag is new is the release workflow's question.
 *
 * release-please writes the version's section in its release pull request, so on main, before the first
 * release, the changelog has none and this fails with that one line. That is the correct state: the
 * release pull request is what can be released, not main.
 */
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT } from "../scripts/checks/lib/repo.ts";
import { CHANGELOG_FILE, readRelease, RELEASE_VERSION, sectionFor, tagOf, VERSION_FILE, versionsIn, type Release } from "./version.ts";

/** Every reason the rung cannot be released as it stands; empty when it can. */
export function releaseProblems({ version, changelog, private: isPrivate }: Release): string[] {
  const problems: string[] = [];
  if (!isPrivate) problems.push('package.json must say "private": true; a rung is released on GitHub, never to a registry');
  const valid = version !== undefined && RELEASE_VERSION.test(version);
  if (version === undefined) problems.push(`${VERSION_FILE} is missing`);
  else if (!valid) problems.push(`${VERSION_FILE} says "${version}", which is not a release version X.Y.Z`);

  if (changelog === undefined) problems.push(`${CHANGELOG_FILE} is missing`);
  else if (valid) {
    const section = sectionFor(changelog, version);
    const newest = versionsIn(changelog)[0];
    if (section === undefined) problems.push(`${CHANGELOG_FILE} has no section for ${version}; release-please writes it in the release pull request (docs/the-release.md)`);
    else if (section === "") problems.push(`${CHANGELOG_FILE}'s section for ${version} is empty; say what the release holds`);
    else if (newest !== version) problems.push(`${CHANGELOG_FILE}'s newest section is ${newest}, but ${VERSION_FILE} says ${version}`);
  }
  return problems;
}

function main() {
  const release = readRelease(REPO_ROOT);
  const problems = releaseProblems(release);
  for (const problem of problems) process.stderr.write(`release:check: ${problem}\n`);
  if (problems.length > 0) process.exitCode = 1;
  else process.stdout.write(`release:check: ${tagOf(release.version!)} is ready to release\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
