# Design: completing the ladder

**Status:** approved 2026-12-16. Each rung's own design arrives in that rung's PR as `rung-N.md`.

Extends [`the-ladder.md`](../the-ladder.md). Where this design differs from that plan, the reason
is in [Changes to the plan](#changes-to-the-plan).

## The pull requests

Each PR is stacked on the one before it and merged in order.

| PR | Contents | Depends on |
|---|---|---|
| **L0** | Repair: every existing rung passes its own `pnpm check` | – |
| **L5** | `rung-05-routes/`: every card navigates | L0 |
| **L6** | `rung-06-reader-features/`: themes, language, settings, tree, calendar, search | L5 |
| **L7** | `rung-07-auth-and-data/`: an account, a server and a database | L6 |
| **L8** | `rung-08-live/`: live and dynamic learning objects | L7 |
| **L9** | `rung-09-testing-the-tests/`: assurance about the assurance | L8 |
| **L10** | Regenerate `rung-10-target/` from the restructured mono-repo (`main` at `5042b993`): the real tree, its own `pnpm check` passing, in the `Check` matrix | the mono-repo PR |

## Rules every rung follows

1. **Start from a copy of the rung below**, as rungs 1–4 do. The first commit of each PR is the
   untouched copy; later commits are the change. Reviewers read from the second commit.
2. **Lift, then trim.** Code comes from the mono-repo, arranged in the rung-10 layout. Remove what
   a later rung introduces. Do not write substitutes: the ladder's promise is "what you read here
   is what you will meet in the mono-repo".
3. **Final paths from the start.** A package appears at its rung-10 path or not at all.
4. **Same gates:** types, layers, dead code, tests, all inside `pnpm check`. No Docker, account or
   network needed. Playwright stays a separate `pnpm test:e2e`, as on rung 4.
5. **Requirements are EARS Rules** in `tests/bdd/features`, numbered on from `@rule-0016`.
6. **Same documents:** `README.md` in the rung-4 shape, plus one new `docs/the-*.md` explaining the
   idea and ending with "Deliberately crude, and which rung fixes it".
7. Each PR updates the status row in the root README and the rung's section of `the-ladder.md`.

## L0: repair the existing rungs

Each rung was extracted clean from `main`, installed from its lockfile, and checked.

| Rung | Result | Cause |
|---|---|---|
| 1 | passes | – |
| 2 | **fails** `check:layers` | `course/types` imports `course/model`; `tools/generate-golden.ts` imports the CLI |
| 3 | passes | – |
| 4 | **fails** types, dead code and 16 tests | details below |
| 10 | **fails** layers, types and tests | details below |

Rungs 2–4 also fail their golden-file tests on Windows, because checkout rewrites line endings.

**Fixes**

- **All:** add a root `.gitattributes` that keeps text files LF.
- **Rung 2:** move the kind list into `course/types` (rung 3 already has `types/kinds.ts`), and
  allow `tools/` to call the composition root.
- **Rung 4:**
  - The package finder looks three folders deep and finds nothing, so its boundary tests check an
    empty list.
  - One path still says `src/format/types`.
  - `fixRoutePaths` crashes when a learning object has no route.
  - The `./$types` import breaks the root type check and knip.
- **Rung 10:** minimum only, because L10 replaces it:
  - untrack 204 generated `dist/` files and the local `.wrangler` databases;
  - delete the duplicate `course/types/types`;
  - add a status note listing what does not run yet.

## Changes to the plan

| Change | Why |
|---|---|
| `platform/runes` arrives at 5, not 10 | Breadcrumbs and the navigator read the current page from it |
| `platform/i18n` moves from 7 to 6 | The language switcher is a setting. It also avoids adding plain strings at 6 only to replace them at 7, and lightens the most crowded rung |
| `services/time` moves from 6 to 10 | It holds learning analytics, not the course calendar. Its main user is the Time app |
| `platform/metrics` moves from 7 to 10 | It serves Prometheus, which arrives with operations |
| Search is placed at 6 | The plan did not place it |

This answers two of the plan's open questions: rung 7 does not need splitting once i18n and metrics
leave it, and assurance stays at rung 9 but adds nothing a contributor must run.
