---
icon:
  type: mdi:map-marker-path
  color: "#0f766e"
---

# A tour of the rung

A reading order through rung 9, and the commands that run it. Paths are relative to
`rung-09-testing-the-tests/`.

## Run it first

```bash
pnpm install
pnpm check                  # types, layers, dead code, ratchets, the tests with coverage, the floors
pnpm check:deep             # property tests, mutation testing and its floors, both builds, the bundle budget
pnpm test:e2e               # the browser tests and the accessibility sweep
pnpm check:worked-failures  # apply each gate's worked failure and require that its check fails
```

`pnpm check` took about two minutes on the machine that built the rung, and `pnpm check:deep` about
eleven. After `pnpm test:mutation`, open `reports/mutation/index.html`: it shows every mutant that
survived, in its source.

## Then read, in this order

1. **`README.md`**, for the layout, and **`docs/the-assurance.md`**, the rung's main document. Each
   of its sections is one check, and each ends with a worked failure.
2. **`reports/`.** Every number the checks compare with. Read the `$comment` or `note` at the top of
   each JSON file: it says how the number was measured and how it may change.
3. **`tools/scripts/checks/ratchets.ts`.** The check that holds the files in `reports/`. It is short,
   and it explains why the other numbers can be trusted.
4. **`tools/scripts/checks/src-unchanged.ts`** and **`tests/conformance/rung-8-src.sha256`.** How
   the rung proves it did not change the product, without needing git.
5. **`tools/scripts/checks/suite-health.ts`** and **`ladder-lessons.ts`** beside it. The first
   reads test files with the TypeScript compiler rather than a regular expression. The second holds
   mistakes this repository made, each of which passed every gate at the time.
6. **`tools/scripts/checks/ears-audit.ts`**, then any feature in `tests/bdd/features/`. Compare a
   `Rule` title with its `@ears-*` tag.
7. **`tests/fuzz/quiz.fuzz.test.ts`.** A property test: a description of the inputs, a property that
   must hold for all of them, a fixed seed. Look for the test marked `.fails`, which records a bug.
8. **`stryker.config.json`**, **`vitest.config.mutation.ts`** and
   **`tools/scripts/checks/mutation-floors.ts`.** Which modules are mutated, which tests run against
   them, and how each score is held to its floor.
9. **`tests/worked-failures/manifest.json`** and one patch, such as `suite-health.patch`. Then run
   `pnpm check:worked-failures suite-health` and watch it apply, fail as expected, and restore.

`docs/architecture.md` has C4 diagrams of the product and of the gates, and the decisions behind
them, for when you want the whole picture.

## Try one thing

Change a floor in `reports/mutation-floors.json` to a lower number and run `pnpm check:ratchets`.
It names the floor, the old value and the new one, and refuses. Put the number back.

## This course

This course is in `learn/` and is built by the rung's own program. `pnpm learn:build` validates it with
`tutors validate`, then writes `learn/json/tutors.json` with `tutors build` and a website in
`learn/html/` with `tutors website`. Git ignores both folders. `pnpm learn` does the same,
then opens the course in this rung's reader. A test,
`tests/unit/learn.test.ts`, holds that the course validates with no errors, builds, and has
exactly two topics.
