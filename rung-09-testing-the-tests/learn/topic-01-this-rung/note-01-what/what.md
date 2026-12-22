---
icon:
  type: mdi:clipboard-check-outline
  color: "#0f766e"
---

# What rung 9 adds

A second layer of checks, whose subject is the first. The product does not change.

## The product stays still

Rung 9's `src/` is rung 8's, file for file. `tests/conformance/rung-8-src.sha256` lists every file of
rung 8's `src/` with the SHA-256 of its content, line endings read as LF, in the form `sha256sum`
writes. `tools/scripts/checks/src-unchanged.ts` hashes the working tree the same way and names every
file changed, missing or added; `pnpm check:src` runs it on its own, and
`tests/conformance/src-unchanged.test.ts` runs it inside `pnpm check`. A rung about the tests must not
quietly fix the code, or its proof that the tests notice a fault would be a proof about different
code.

## Ten checks, each with one question

Everything else the rung adds sits in three folders: `tests/`, `tools/scripts/checks/` and `reports/`.

| Check | The question | Where it runs |
|---|---|---|
| `src/` is rung 8's | Did this rung change the product? | `pnpm check` |
| Suite health | Are tests skipped, focused, empty, or never collected? | `pnpm check` |
| EARS audit | Is each requirement one well-formed sentence, and proven? | `pnpm check` |
| Coverage floors | Has tested code become untested? | `pnpm check` |
| Generator corpus | Did the output change for a real course? | `pnpm check` |
| Ratchets | Was a floor, a budget or a list of known findings loosened? | `pnpm check` |
| Fuzzing | What about the inputs nobody thought of? | `pnpm check:deep` |
| Mutation floors | If the code were wrong, would a test fail? | `pnpm check:deep` |
| Bundle budget | Did the page get heavier? | `pnpm check:deep` |
| Accessibility sweep | Does every kind of page pass axe, in every look? | `pnpm test:e2e` |

Some of them in a sentence each:

- **Mutation testing.** Stryker (`stryker.config.json`) changes thirteen chosen modules one small
  edit at a time, such as `<` to `<=`, and runs the tests that reach each change. The share of
  changes that make a test fail is the module's score, and `reports/mutation-floors.json` holds each
  module to its own floor.
- **Property tests.** `tests/fuzz/` uses fast-check to generate quizzes, notebooks and request bodies,
  with a fixed seed (20261216) so that a run can be repeated.
- **The EARS audit.** `tools/scripts/checks/ears-audit.ts` holds every Gherkin `Rule` title to one
  sentence in one of the five EARS shapes, with exactly one "shall" after the name of the system.
- **Suite health.** `tools/scripts/checks/suite-health.ts` reads every test file with the
  TypeScript compiler and reports `.skip`, `.only`, a test with no assertion, and a file no runner
  collects.
- **The corpus.** `tools/scripts/checks/generator-corpus.ts` builds a synthetic course with both
  generators and compares the output with a committed snapshot.

## Numbers in one place

Every number a check compares with is a file in `reports/`: coverage floors, mutation floors, bundle
budgets, and three lists of known findings. `pnpm check:ratchets` compares each with the last commit
and refuses a change that loosens one. Floors only go up, budgets only go down, and lists only
shrink.

## Each gate is shown failing

`tests/worked-failures/` holds one small patch per gate: a change that breaks something, the command
that should catch it, and lines that command must print. `pnpm check:worked-failures` applies each
patch, runs the command, requires the failure, and takes the patch out again. The same patches and
outputs are quoted in `docs/the-assurance.md`, so the document cannot drift from what the checks do.

## What the checks found

Two bugs in `src/`, both found by property tests: a quiz whose first question has no text disappears
without `tutors validate` naming it, and a notebook file that is not a notebook stops the whole build.
Neither is fixed here, because `src/` must stay rung 8's. Each is recorded as a test marked `.fails`
and a line in `reports/suite-health-known-findings.txt`.
