// node --test ".github/scripts/*.test.mjs"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problemWith } from './pr-title.mjs';

test('accepts every type, with and without a scope or a breaking mark', () => {
  for (const title of [
    'feat: tutors --version prints the version',
    'fix(rung-03): keep the package list sorted',
    'feat(rung-07)!: DATABASE_URL is required',
    'refactor!: one composition root',
    'docs(rung-01): explain the release',
    'perf: render the tree once',
    'test(rung-09): a ratchet for bundle sizes',
    'chore: release rung-08 1.0.0',
    'ci: run zizmor on workflow changes',
    'build(rung-04): pin pnpm',
    'revert: feat(rung-05): reshape the topic route',
  ]) {
    assert.equal(problemWith(title), null, title);
  }
});

test('refuses an unknown type and names the allowed ones', () => {
  assert.match(problemWith('feature: a thing'), /"feature" is not one of the types/);
  assert.match(problemWith('Rung 8: quizzes and notebooks'), /type\(scope\)!: subject|is not one of/);
});

test('refuses a title that is not shaped type(scope)!: subject', () => {
  for (const title of [
    'feat:no space after the colon',
    'feat(): empty scope',
    'feat(Rung 3): a scope with a space',
    'feat(rung-03) : space before the colon',
    'feat!(rung-03): breaking mark before the scope',
    'Feat: capital type',
    'feat: ',
    'Merge pull request #12 from tutors-sdk/chore/themed-rung-folders',
  ]) {
    assert.notEqual(problemWith(title), null, title);
  }
});

test('refuses an empty title and one padded with white space', () => {
  assert.equal(problemWith(''), 'The title is empty.');
  assert.equal(problemWith(undefined), 'The title is empty.');
  assert.match(problemWith(' feat: padded'), /white space/);
});
