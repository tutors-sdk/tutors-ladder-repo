// Checks that a pull request title is a Conventional Commit that release-please can read.
//
//   type(scope)!: subject
//
// Pull requests are squash-merged, so the title becomes the commit on main, and release-please reads
// those commits to choose the next version and write the changelog (docs/releasing.md). The scope is
// optional (for example `rung-03`); `!` marks a breaking change.
//
// Run as `PR_TITLE='feat(rung-03): …' node .github/scripts/pr-title.mjs`; tests in pr-title.test.mjs.
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const TYPES = ['feat', 'fix', 'perf', 'docs', 'test', 'refactor', 'chore', 'ci', 'build', 'revert'];

const PATTERN = new RegExp(`^(?<type>${TYPES.join('|')})(?:\\((?<scope>[a-z0-9][a-z0-9-]*)\\))?(?<breaking>!)?: (?<subject>\\S.*)$`);

/** Returns the problem with a title, or null when it is a Conventional Commit. */
export function problemWith(title) {
  if (typeof title !== 'string' || title.trim() === '') return 'The title is empty.';
  if (title !== title.trim()) return 'The title starts or ends with white space.';
  const match = PATTERN.exec(title);
  if (match) return null;
  const type = /^([A-Za-z]+)/.exec(title)?.[1];
  if (type && !TYPES.includes(type)) {
    return `"${type}" is not one of the types: ${TYPES.join(', ')}.`;
  }
  return 'Write it as type(scope)!: subject, for example "fix(rung-03): keep the package list sorted". The scope and "!" are optional.';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const title = process.env.PR_TITLE ?? '';
  const problem = problemWith(title);
  if (problem) {
    console.log(`::error title=Pull request title::${problem} The title becomes the commit on main, which release-please reads.`);
    process.exit(1);
  }
  console.log(`The title is a Conventional Commit: ${title}`);
}
