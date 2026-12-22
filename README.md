# The Tutors ladder

A way into the Tutors SDK for people who already publish Tutors courses.

You know the format from the outside: `course.md`, `topic-01-…/`, a PDF beside a `talk-`
folder, `properties.yaml`. This repository is the inside, introduced one rung at a time. Each
rung is a complete, working Tutors monorepo in its own right — you can clone it, install it,
run it, and read all of it. Each rung adds one idea, and the directory it earns.

This ladder focuses on how the `src/` folder is organized and grows toward the rung-10 target.
QA, deployment and operational structure receive less attention on the way up; rung 10 is the
mono-repo itself, so the top-level folders shown below are the ones the real repository uses.
The target is influenced by the
[Tutors repository structure proposal](https://github.com/tutors-sdk/tutors-mono-repo/blob/main/docs/REPO-STRUCTURE-PROPOSAL.md),
but this ladder's revised structure supersedes that document for the organization explored here.

The climb ends where the real repository begins: able to open a pull request against
[tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo).

## The rungs

| | Rung | Theme | Status |
|---|---|---|---|
| 1 | [`rung-01-static-site/`](./rung-01-static-site) | **Your folder, read by a program.** `npx tutors website` — a complete static course, built from files alone | Completed |
| 2 | [`rung-02-course-format/`](./rung-02-course-format) | **The format is the product.** `tutors build` writes `tutors.json`, `tutors validate` checks the folder it came from | Completed |
| 3 | [`rung-03-package-boundaries/`](./rung-03-package-boundaries) | **A workspace, and the boundaries that earn it.** Five packages, one door each, and the gates that keep the graph honest | Completed |
| 4 | [`rung-04-reader-shell/`](./rung-04-reader-shell) | **Skeleton, a shell, and the course home page.** The browser arrives in three steps (rungs 4–6); this one wires Tailwind + Skeleton as the mono-repo does and renders `/` — its cards deliberately go nowhere yet | Completed |
| 5 | [`rung-05-routes/`](./rung-05-routes) | **Every card navigates.** A typed route for each kind of page, found by its whole URL as the real reader does; the mono-repo's three component layers; the chosen course carried in every link | Completed |
| 6 | [`rung-06-reader-features/`](./rung-06-reader-features) | **The reader grows up.** Themes, preferences that survive a reload, six languages through `platform/i18n`, the course navigation column, course tree, calendar and search, checked with axe and the keyboard | Completed |
| 7 | [`rung-07-auth-and-data/`](./rung-07-auth-and-data) | **An account, a server and a database.** A lecturer locks a topic and students stop seeing it: GitHub sign-in, the reader's own server, the course's educator list as the one authorization check, and row-level security on every table | Completed |
| 8 | [`rung-08-live/`](./rung-08-live) | **Live and dynamic learning objects.** Quizzes, notebooks and whiteboards render; a student's presence reaches the lecturer's online list and Tutors Live, the first second application, through a Realtime port with a budgeted gateway and adapters | Completed |
| 9 | [`rung-09-testing-the-tests/`](./rung-09-testing-the-tests) | **The tests are tested.** No product change: mutation floors, seeded fuzzing, the EARS audit, suite health, coverage floors, a generator corpus, a bundle budget and an accessibility sweep, each with a worked failure, and floors that only rise | Completed |
| 10 | [`rung-10-target/`](./rung-10-target) | **The implemented target.** The real mono-repo, regenerated from one commit of its `main`: the complete Tutors system in the five source areas, whose `pnpm check` is the mono-repo's own "Build & Test" gate | Completed |

All ten rungs are implemented. See
[`docs/the-ladder.md`](./docs/the-ladder.md) for the staged proposal and the reasoning behind it.

## How a rung is built

Every rung holds itself to the same three gates, from the first one:

```bash
pnpm check      # types, architecture, tests
```

Nothing in a rung is a teaching mock. The code is the real Tutors code with the parts a later
rung introduces removed — so what you read here is what you will meet in the monorepo.

## Structure

Each rung uses the final source-area names, introducing packages as the rung needs them. The
rung-10 tree is the mono-repo's, with its homes for tests, tools, reports, releases and operations.
Generated files, `node_modules` and package internals are omitted.

```text
rung-10-target/
├─ src/
│  ├─ apps/
│  │  ├─ cli/                       the tutors program; cli/npm/tutors/ is its npm package
│  │  └─ reader/ · catalogue/ · validator/ · live/ · time/
│  ├─ course/
│  │  ├─ creation/ · model/ · quiz/ · rules/ · types/
│  │  └─ generator/tutors/ · tutors-lite/
│  ├─ ui/
│  │  ├─ accessibility/ · navigation/ · primitives/ · themes/ · tours/
│  │  └─ components/src/content/ · layout/ · structure/ · time/ · validation/
│  ├─ services/
│  │  ├─ community/realtime/ · realtime-supabase/
│  │  ├─ course/ · data/ · time/
│  │  └─ identity/connect/ · sveltekit/
│  └─ platform/
│     ├─ app-config/ · identity/ · i18n/ · logger/ · metrics/
│     └─ privacy/ · rbac/ · runes/ · runtime/
├─ tests/                            every suite by kind: unit, bdd, architecture, conformance, fuzz, …
├─ tools/                            scripts and checks, shared configs, patches
├─ reports/api/                      API surface reports for the published packages
├─ release/                          release claims, rules and harness inputs
├─ operate/                          deployment, observability, Supabase migrations
├─ docs/                             the mono-repo's guides, and the ladder's architecture document
└─ .github/                          the mono-repo's workflows: read by its tests, never run here
```

Earlier rungs add folders beneath the same source areas as they become useful; they do not teach
a temporary structure that must be replaced at rung 10.

For the full rung-by-rung proposal and rationale, see [docs/the-ladder.md](./docs/the-ladder.md).
