# Rung 8 — Live and dynamic learning objects

Rung 8 answers one question: **what changes when the content, or the class, is live?** The three kinds of learning object every earlier rung typed and left out now render: a quiz is marked as it is answered, a notebook laid out cell by cell, a whiteboard drawn in Excalidraw and saved while the student draws. And the reader learns who else is here: a signed-in student who shares presence appears in the lecturer's online list and in **Tutors Live**, a second application built from the same packages as the reader and importing none of it. Pages reach Realtime only through a port: a gateway that holds the rate budget, the channel ceiling and jittered rejoin, in front of a Supabase adapter, an offline adapter for when nothing is configured, and an in-memory adapter the tests drive. See [docs/the-ports.md](docs/the-ports.md), which follows the port, the adapters and the optimistic updates through the code; the server is in [docs/the-server.md](docs/the-server.md), preferences in [docs/the-preferences.md](docs/the-preferences.md) and the routes in [docs/the-routes.md](docs/the-routes.md).

The architecture, in C4 diagrams, the workspace rules, the flows and the design decisions behind them, is in [docs/architecture.md](docs/architecture.md).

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

## Run the reader, and Tutors Live

```bash
pnpm install
pnpm dev                   # anonymous, as before: build the fixture course, then serve on :5173
pnpm dev:signed-in         # the same with sign-in on, a stand-in GitHub and an in-memory database
pnpm check                 # types, layers, dead code and every test, with no Docker and no network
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
pnpm test:e2e              # build, then drive the reader and Tutors Live in Chromium: anonymous, and signed in as two people
```

## Learn

[`learn/`](learn/) is a very small Tutors course about this rung: what it adds and why, a tour of the
code, and the ideas behind it (publish and subscribe and presence, ports and adapters, continuous
integration and delivery). `pnpm learn:build` validates it and builds it with this rung's own `tutors`,
into `learn/json/` and `learn/html/`, which git ignores. `pnpm learn` does the same, then opens the course in this rung's reader. `tests/unit/learn.test.ts` holds that it builds and validates.

## Rung 8 source layout

```text
src/
├─ apps/
│  ├─ cli/                         CLI composition root
│  ├─ live/                        Tutors Live: every course being read, and who is reading what
│  └─ reader/                      SvelteKit reader, with its server
│     └─ src/
│        ├─ hooks.server.ts        logging, language, security headers, the identity handle
│        ├─ lib/server/api/        authorization, validation, the service-key store
│        └─ routes/                + (course-reader)/quiz · notebook · whiteboard ·
│                                  api/presence · api/live/activity · api/whiteboard · version
├─ course/
│  ├─ model/ · types/              shared course model and contract, now with all nineteen kinds
│  ├─ rules/                       + quiz/: the quiz format, which `tutors validate` checks
│  ├─ quiz/                        quiz scoring
│  └─ generator/                   authoring/ · site/
├─ platform/
│  └─ app-config/ · i18n/ · identity/ · logger/ · privacy/ · rbac/ · runes/ · runtime/
├─ services/
│  ├─ community/                   presence, Live's feed, and the browser's database client
│  │  ├─ realtime/                 the Realtime port and its budgeted gateway
│  │  └─ realtime-supabase/        the Supabase adapter
│  ├─ course/ · data/
│  └─ identity/                    connect/ (now with presence sharing) · sveltekit/
└─ ui/
   ├─ accessibility/ · themes/ · navigation/ · primitives/
   └─ components/src/              content/ (+ quiz · notebook · whiteboard) · layout/ · structure/ ·
                                   time/ (only the cards Tutors Live shows)

operate/supabase/                  + presence, whiteboards and Live's budget, behind row-level security
tests/support/memory-realtime.ts   the in-memory adapter the gateway is tested through
tests/e2e/                         + the three kinds; signed-in/live.spec.ts follows a student into Live
tools/release/                     the release kit, carried up; realtime.ts holds the messages Live is sent
```

The layer rules gain one: `apps-import-no-other-app`, so Tutors Live and the reader share packages, never each other's code, and Rule 0062 makes it fire. Only the Supabase adapter drives Realtime channels (Rule 0063). The rest stand as rung 7 left them: nothing a browser loads reaches a server module, a database client is made in `services/community` and the reader's `lib/server` only, and `platform/` imports no service. The requirements are Rules 0044 to 0063 in `tests/bdd/features/{realtime,presence,dynamic,apps}.feature`, with the new routes in `tests/security/routes.test.ts` and the new tables and functions in `data.feature`.

## Release it

As on rung 7, with two apps in one release: the reader and Tutors Live are built once each and
shipped as two archives, `tutors-rung-08-reader-<version>.zip` and
`tutors-rung-08-live-<version>.zip`, with one manifest naming both. Both show the version in the
footer and answer `GET /version`. The Realtime messages the reader's server sends Live join the
contract, read from `RealtimeMessages` in `@tutors/community`: an event or a field removed or
retyped needs a major release, one added a minor.

```bash
pnpm release:check    # pnpm check, then: version, changelog, licence, privacy, the bump, the environment, the Realtime events and the gates
pnpm release:pack     # the demo site, the schema, both servers, the manifest, notes and SHA256SUMS
pnpm release:verify   # the browser tests, axe, sign-in and Live included, against the servers started from their archives
pnpm release:record   # after a release, on its tag: write reports/released/ and commit it
```

From this rung nobody writes the release pull request. release-please reads the Conventional
Commit titles that reached `main` (`feat(rung-08): …`, `fix(rung-08): …`) and writes the version
and the changelog section itself. So on `main` `CHANGELOG.md` holds only its heading, and
`pnpm release:check` says `CHANGELOG.md has no section for 1.0.0`. That line is expected there:
the release pull request is what gets released, and it has the section. The details are in
[docs/the-release.md](docs/the-release.md); the maintainer's runbook is
[docs/releasing.md](../docs/releasing.md).

**Exercise.** On a branch, run `pnpm release:record`, then write a release-please section by hand,
`## 1.0.1 (2026-12-30)`, and set the version to 1.0.1, as a `fix` commit would. Remove `sentiment`
from `LoUser` in `src/services/community/src/types.svelte.ts`, and run
`node tools/release/check.ts`. What does a Live tab of 1.0.0 do with an event that has no
sentiment? Which commit title would have made release-please propose the right version? Then
put `sentiment` back and add an optional `duration` to `LoRecord` instead: which version does
that need, and why does `tests/contract/realtime.test.ts` fail until the server sends it?
Discard the branch when you are done.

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
- **Rungs 9–10:** add quality tooling, and the remaining applications and operations, among them `services/time` and `platform/metrics`.

For the detailed staged plan and each rung's boundaries, see [docs/the-ladder.md](../docs/the-ladder.md).
