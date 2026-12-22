# Rung 9 — The tests are tested

Rung 9 answers one question: **how do we know the tests would notice?** It adds no product feature. `src/` is rung 8's, byte for byte apart from line endings, and a check proves it (`tests/conformance/rung-8-src.sha256`). What it adds is a second layer of checks, whose subject is the first: mutation testing, which breaks the code on purpose to see which tests fail; seeded property tests, which try inputs nobody wrote down; an audit of the requirements' wording; a health check of the suite itself; coverage floors; a corpus course whose generated output is compared with a snapshot; a client bundle budget; and an accessibility sweep over every kind of page. Their floors, budgets and known findings live in `reports/`, and only tighten. Each gate has a worked failure: a small patch that breaks something, the command that catches it and what it prints, all run for real by `pnpm check:worked-failures`. See [docs/the-assurance.md](docs/the-assurance.md).

The architecture, with C4 diagrams of the product and of the gates and the decisions behind them, is in [docs/architecture.md](docs/architecture.md).

## Ladder status

| Rung | Focus | Status |
|---|---|---|
| 1 | Course folders become a static website | Completed |
| 2 | `tutors.json` contract and course validation | Completed |
| 3 | Workspace packages and dependency boundaries | Completed |
| 4 | Skeleton reader and course home page | Completed |
| 5 | Typed routes for learning-object cards | Completed |
| 6 | Themes, settings, course tree and calendar | Completed |
| 7 | Account, server and database | Completed |
| 8 | Live and dynamic learning objects | Completed |
| 9 | Quality gates and assurance checks | Completed |
| 10 | Complete Tutors system in the target structure | Completed |

## Run the reader, and the checks

```bash
pnpm install
pnpm dev                   # anonymous, as before: build the fixture course, then serve on :5173
pnpm dev:signed-in         # the same with sign-in on, a stand-in GitHub and an in-memory database
pnpm check                 # types, layers, dead code, ratchets, the tests with coverage, and the floors
pnpm check:deep            # property tests, mutation testing and its floors, both builds and the bundle budget
```

`pnpm dev` needs nothing. Topic 3 of the minimal course, "Live and dynamic", holds a quiz, a notebook and a whiteboard; anonymous, the whiteboard can be drawn on but not saved. `pnpm dev:signed-in` needs nothing either: it uses the mono-repo's stand-in GitHub, which signs you in as `lecturer` (an educator of the fixture course) or `student`, and the mono-repo's persistence stub for data, on port 6173. Use a second browser, or a private window, for the second account. Every secret it uses is a test value, labelled as one, and it refuses to start with `NODE_ENV=production`.

Tutors Live runs beside it, on :5175, reading the same stub:

```bash
PUBLIC_ANON_MODE=FALSE PUBLIC_SUPABASE_URL=http://localhost:6173 \
PUBLIC_SUPABASE_ANON_KEY=stand-in PUBLIC_READER_ORIGIN=http://localhost:5173 pnpm dev:live
```

**There is no local Realtime broker**, here or in the mono-repo. Locally, Live reads the activity the reader's server stored, a minute at a time; a student arriving over Realtime, the instant way, needs a Supabase project (the variables in [`.env.example`](.env.example)). Without one, the reader and Live use the offline adapter and send nothing. The tests drive the real gateway through an in-memory adapter instead.

```bash
pnpm db:up                 # optional: Postgres and PostgREST in Docker, with every migration applied
pnpm dev:signed-in --db    # keep the signed-in reader's data there, behind its policies
pnpm db:down               # stop it and throw its data away
```

A deployment sets the variables in [`.env.example`](.env.example): a GitHub OAuth app, a Supabase project and a session secret, and for Tutors Live the two applications' origins. Unset, the reader is anonymous.

Preferences (the button at the top right) sets the theme, light or dark, the code style and the language. Search opens with the button, Ctrl+K or `/`. The minimal fixture course is the default; `/` opens it at `/course/localhost:5173`. To open another published course, pass the URL of its `tutors.json` document:

```text
http://localhost:5173/?course=https%3A%2F%2Fexample.org%2Fcourse%2Ftutors.json
http://localhost:5173/?course=/demo-course/tutors.json     the demo fixture, served beside the reader
```

```bash
pnpm test:e2e              # build, then drive the reader and Tutors Live in Chromium, and sweep every kind of page with axe
pnpm check:worked-failures # apply each gate's worked failure, and require that its check fails as documented
```

## Learn

[`learn/`](learn/) is a very small Tutors course about this rung: what it adds and why, a reading order through the checks, and the ideas behind them (mutation and property-based testing, ratchets, and a release as a claim with evidence). `pnpm learn:build` validates it with the rung's own `tutors`, then writes `learn/json/` and a website in `learn/html/`, which git ignores. `pnpm learn` does the same, then opens the course in this rung's reader. `tests/unit/learn.test.ts` holds that it validates, builds and has two topics.

## Rung 9 layout

`src/` is rung 8's and is not shown. Rung 9 adds:

```text
learn/                              a very small course about this rung, built by `pnpm learn`
reports/                            floors, budgets and known findings; each only tightens
├─ coverage-floors.json             per package and in total
├─ mutation-floors.json             per mutated module
├─ bundle-budgets.json              the reader's and Tutors Live's client bundles
├─ ears-audit-baseline.txt          · suite-health-known-findings.txt · a11y-known-violations.txt
tests/
├─ fuzz/                            seeded property tests: quizzes, notebooks, the writing routes
├─ conformance/                     src/ is rung 8's: a manifest of content hashes
├─ generator/                       upstream's corpus course, plus a quiz, and the snapshot of its output
├─ suite-health/                    the suite's own health, the EARS audit, the floors and the ratchets
├─ performance/                     the bundle budget's unit tests
├─ a11y/                            axe over one page of every kind, in three looks
└─ worked-failures/                 one patch per gate, and the manifest that runs them
tools/scripts/
├─ checks/                          ears-audit · suite-health · ladder-lessons · coverage-floors ·
│                                   mutation-floors · bundle-budget · generator-corpus · ratchets ·
│                                   src-unchanged
└─ worked-failures.ts
tools/release/                      the release kit, carried up from rung 8; evidence.ts gathers what the
                                    checks measured, floors.ts holds the floors from one release to the next
stryker.config.json · vitest.config.mutation.ts · vitest.config.fuzz.ts
```

Nineteen Rule titles are reworded so that each is one EARS sentence naming its system, and four Rules gain the `@active` and `@inactive` scenarios their pattern asks for; no Rule's meaning or test changes. The requirements are still Rules 0001 to 0063, with the release's, Rules 0064 to 0084, carried up from rung 8; three of those titles are reworded for the audit in the same way ("would", "may" and "it" before "shall").

## Release it

As on rung 8, and the release carries its evidence. `pnpm release:pack` gathers what the checks
measured on the commit being released into `tutors-rung-09-evidence-<version>.json`: coverage
against its floors, each mutated module's score against its floor, each app's bundle against its
budget, the ratchet against the last release, and the counts of the EARS audit and of suite
health, each with the file it was read from. It refuses to pack without the reports `pnpm check`
and `pnpm check:deep` write. The release job adds a bill of materials and a provenance
attestation for every file; the rung makes neither.

```bash
pnpm release:check    # pnpm check, then: version, changelog, licence, privacy, the bump, the environment, the Realtime events, the floors and the gates
pnpm check:deep       # the deep checks: the release job runs them here, and the pack needs their report
pnpm release:pack     # the demo site, the schema, both servers, the manifest, the evidence, notes and SHA256SUMS
pnpm release:verify   # the browser tests, axe, sign-in and Live included, against the servers started from their archives
pnpm release:record   # after a release, on its tag: write reports/released/, the contract and the floors, and commit it
```

`pnpm release:pack --without-deep` packs a trial without `check:deep`'s report, and the evidence
says `"complete": false`. `check:deep` gates the release, not the pull request: it takes between
seven and twelve minutes. As on rung 8, `CHANGELOG.md` holds only its heading on `main`, and `pnpm release:check`
says `CHANGELOG.md has no section for 1.0.0` there; release-please writes the section in the
release pull request. Release candidates are not built here; rung 10 builds them. The details
are in [docs/the-release.md](docs/the-release.md); the maintainer's runbook is
[docs/releasing.md](../docs/releasing.md).

**Exercise.** On a branch, run `pnpm release:record`, then lower one floor in
`reports/mutation-floors.json` and commit it, so that `pnpm check:ratchets` against `HEAD` has
nothing to say. Run `node tools/release/check.ts`: which line refuses the release, and what does
it compare with? Then put the floor back, delete `reports/mutation/`, and run `pnpm release:pack`
and `pnpm release:pack --without-deep`. Open the evidence file from the second: what does it
say it lacks, and why is a file like that never attached to a release? Discard the branch when
you are done.

## Rung 10 is the target

The ladder uses the final source areas from the beginning and introduces their packages as each rung needs them. Rung 10 expands the same shape into the complete Tutors system:

```text
src/
├─ apps/
│  ├─ cli/npm/tutors/              unified CLI npm wrapper
│  └─ reader/ · catalogue/ · validator/ · live/ · time/
├─ course/
│  ├─ creation/ · model/ · quiz/ · rules/ · types/
│  └─ generator/
│     ├─ tutors/ · tutors-lite/
├─ ui/
│  ├─ accessibility/ · navigation/ · primitives/ · themes/ · tours/
│  └─ components/src/
│     └─ content/ · layout/ · structure/ · time/ · validation/
├─ services/
│  ├─ community/                   realtime/ · realtime-supabase/
│  ├─ course/ · data/ · time/
│  └─ identity/                    connect/ · sveltekit/
└─ platform/
   ├─ app-config/ · identity/ · i18n/ · logger/ · metrics/
   └─ privacy/ · rbac/ · runes/ · runtime/
```

The repository-level structure grows with the product and its quality gates:

```text
.
├─ src/                             applications, course, UI, services and platform
├─ tests/                           unit, component, integration, BDD, browser and quality checks
├─ reports/                         generated API surfaces, baselines and check reports
├─ tools/                           generators and developer/check scripts
├─ operate/                         deployment and operational configuration
└─ docs/                            ladder plan, architecture and contributor guidance
```

`course/` groups course types, rules, authoring and generation. `ui/` contains browser-facing components and visual systems. `services/` owns feature and integration services; `platform/` holds shared runtime capabilities; `apps/` contains executable entry points. The later rungs add to these areas rather than teaching a temporary folder structure.

## How the ladder gets there

- **Rung 1:** `apps/cli` and `course/{model,generator}`; generate a static website.
- **Rung 2:** add `course/types` and `course/rules`; publish and validate `tutors.json`.
- **Rung 3:** make those course areas and the CLI workspace packages with explicit dependency boundaries.
- **Rung 4:** add the reader, course service and the UI pieces needed for its home page.
- **Rung 5:** add typed learning-object routes, the three UI layers and `platform/runes`.
- **Rung 6:** add `ui/themes`, `ui/accessibility` and `platform/i18n`; preferences, six languages, the course navigation column, tree, calendar and search.
- **Rung 7:** add the reader's server, `platform/{app-config,identity,logger,privacy,rbac,runtime}`, `services/{identity,data,community}` and `operate/supabase`; sign-in, roles, content locks and row-level security.
- **Rung 8:** add `apps/live`, `course/quiz`, `services/community/{realtime,realtime-supabase}` and the quiz, notebook, whiteboard and Live components; presence, the Realtime port and optimistic updates.
- **Rung 9:** add `reports/`, `tools/scripts/checks` and the tests of the tests; `src/` does not change.
- **Rung 10:** add the remaining applications and operations, among them `services/time` and `platform/metrics`.

For the detailed staged plan and each rung's boundaries, see [docs/the-ladder.md](../docs/the-ladder.md).
