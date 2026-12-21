# Rung 9 design: assurance about the assurance

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** how do we know the tests would notice? **No product change:** `src/` is
identical to rung 8, and a test proves it.

```text
rung-09-testing-the-tests/
├─ tests/    + fuzz · mutation · generator · conformance · performance · suite-health · a11y
├─ tools/scripts/checks/                       the scripts that judge the suite
└─ reports/                                    floors, budgets and known findings
```

| Check | Question it asks |
|---|---|
| Mutation floors | If the code were wrong, would a test fail? |
| Fuzzing | What about inputs nobody thought of? |
| EARS audit | Is each requirement well formed and proven? |
| Suite health | Are tests skipped, focused or empty? |
| Coverage floors | Has tested code become untested? |
| Generator corpus | Did the output change for a real course? |
| Bundle budget | Did the page get heavier? |

Each ships with a **worked failure**: a small patch in the docs that breaks the code or weakens a
test, and the check that catches it. Floors only go up. `pnpm check` stays quick; mutation and
fuzzing run under `pnpm check:deep`.

Lighthouse, load testing, container and release checks stay at rung 10, which has something to
deploy.

## As built

Built as designed, with two checks the brief added: an accessibility sweep (`tests/a11y`) and a
ratchet check (`pnpm check:ratchets`) that refuses a loosened floor, budget or list of known
findings. `rung-09-testing-the-tests/docs/the-assurance.md` describes every check, with its worked failure; the floors
and budgets are in `rung-09-testing-the-tests/reports/`. `src/` is rung 8's at 88922ae, proved by
`tests/conformance/src-unchanged.test.ts`, which hashes it against a manifest and needs no git.
Deviations, each recorded where it is made:

**From the design**

- There is no `tests/mutation/`. Stryker's configuration is `stryker.config.json`, and the suites it
  runs are chosen in `vitest.config.mutation.ts`; the floors' own tests are in
  `tests/suite-health/floors.test.ts`.
- The worked failures are patches in `tests/worked-failures/`, quoted in the document, and
  `pnpm check:worked-failures` applies each one and requires the failure the document shows. It is
  not part of `pnpm check`: three of them build an app or run Stryker.
- Coverage runs in `pnpm check`, not only in `check:deep`, because a floor that is checked only
  sometimes is loosened the rest of the time. It made the quick gate slower; the timings are in the
  document.
- The bundle budget runs in `pnpm check:deep`, after both builds, since `pnpm check` builds nothing.
- The generator corpus is compared with a committed snapshot, not with the base branch's
  generator, so it needs neither git nor the network. Upstream's two remote courses are not lifted.
- Mutation covers thirteen modules chosen by hand, not upstream's nightly sweep of every library.
  Static mutants are ignored. The component steps for presence and locks, and the structural suites,
  sit out the mutation run.

**Found on the way**

- Stryker's sandbox and pnpm's workspace links: the copy of the rung that Stryker mutates links its
  packages back to the original `src/`, so a test that imports a workspace package by name ran the
  unmutated code. The first run scored the Realtime gateway 0, with 54 covered mutants that ran no
  test. `vitest.config.mutation.ts` resolves every workspace package to the sandbox's own source,
  and `mutation-floors.ts` fails on any covered survivor that ran no test (`ran-no-tests`).
- Two bugs in `src/`, found by the property tests, are recorded as `it.fails` tests and known
  findings, not fixed: a quiz whose first question lacks its `question:` line loses it silently, and
  a `.ipynb` that is not a notebook stops the whole build.
- The EARS audit reworded 19 Rule titles and added four `@active`/`@inactive` tags, without changing
  what any Rule requires; six Rules are baselined.
- Measuring coverage slows every test. Vitest's per-test timeout went from 5 seconds to 120 for the
  node project and 30 for the components, and the API-surface test's from 120 to 300. That test
  builds a TypeScript program per package, which V8's coverage slowed tenfold (eighteen minutes on a
  busy machine); it covers no product code, so `pnpm check` runs it after the coverage run, without
  coverage (`pnpm test:packages`).
- Rung 8's Vitest configurations were never type-checked, and do not pass: the Svelte plugin is
  built against Vite 8 and Vitest 3.2 against Vite 7. They run correctly; the floors' tests load them
  by a path the type checker does not follow.
- The reader and Live builds needed more than Playwright's three minutes on a busy machine; the
  web servers now have ten.
- Rung 8's package test listed each package's sources with a recursive directory read that went
  through `node_modules` and, on Windows, pnpm's links into the whole store, before throwing those
  files away. On a busy machine it never finished. It now skips generated folders as it walks.
- `rung-09-testing-the-tests/docs/architecture.md` was added at the ladder's request, with diagrams of the gates.
