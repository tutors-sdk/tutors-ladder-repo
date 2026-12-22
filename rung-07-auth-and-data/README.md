# Rung 7 — An account, a server and a database

Rung 7 gives the reader a server and one feature that needs it: **a lecturer locks a topic, and students stop seeing it.** A reader signs in with GitHub; the reader's server (SvelteKit's Node adapter) keeps the session, decides from the course's own published list of educators who may lock its content, and writes the lock with a key only it holds; Postgres keeps the lock behind row-level security, and every student's reader reads it with the public key and leaves the topic out. Course pages are still drawn in the browser. Anonymous reading, the default, needs none of it. See [docs/the-server.md](docs/the-server.md), which follows one lock from the click to the policy; preferences are in [docs/the-preferences.md](docs/the-preferences.md) and the routes in [docs/the-routes.md](docs/the-routes.md).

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

## Run the reader

```bash
pnpm install
pnpm dev                   # anonymous, as before: build the fixture course, then serve on :5173
pnpm dev:signed-in         # the same with sign-in on, a stand-in GitHub and an in-memory database
pnpm check                 # types, layers, dead code and every test, with no Docker and no network
```

`pnpm dev` needs nothing. `pnpm dev:signed-in` needs nothing either: it uses the mono-repo's stand-in GitHub, which signs you in as `lecturer` (an educator of the fixture course) or `student`, and the mono-repo's persistence stub for data. Use a second browser, or a private window, for the second account. Every secret it uses is a test value, labelled as one, and it refuses to start with `NODE_ENV=production`.

```bash
pnpm db:up                 # optional: Postgres and PostgREST in Docker, with every migration applied
pnpm dev:signed-in --db    # keep the signed-in reader's data there, behind its policies
pnpm db:down               # stop it and throw its data away
```

A deployment sets the variables in [`.env.example`](.env.example): a GitHub OAuth app, a Supabase project and a session secret. Unset, the reader is anonymous.

Preferences (the button at the top right) sets the theme, light or dark, the code style and the language. Search opens with the button, Ctrl+K or `/`. The minimal fixture course is the default; `/` opens it at `/course/localhost:5173`. To open another published course, pass the URL of its `tutors.json` document:

```text
http://localhost:5173/?course=https%3A%2F%2Fexample.org%2Fcourse%2Ftutors.json
http://localhost:5173/?course=/demo-course/tutors.json     the demo fixture, served beside the reader
```

```bash
pnpm test:e2e              # build, then drive the reader in Chromium: anonymous, and signed in as two people
```

## Learn

[`learn/`](learn/) is a very small Tutors course about this rung: what it adds and why, a reading order through the code, and the ideas behind it (authentication against authorisation, sessions and OAuth, row-level security and the server/client boundary, configuration, migrations and going back). `pnpm learn:build` validates it and builds it with the rung's own `tutors`, into `learn/json/` and `learn/html/`, which git ignores. `pnpm learn` does the same, then opens the course in this rung's reader. `tests/unit/learn.test.ts` holds that it builds and validates.

## Rung 7 source layout

```text
src/
├─ apps/
│  ├─ cli/                         CLI composition root
│  └─ reader/                      SvelteKit reader, now with a server
│     └─ src/
│        ├─ hooks.server.ts        logging, language, security headers, the identity handle
│        ├─ lib/server/api/        authorization, validation, the service-key store
│        ├─ lib/lock-store.ts      the content locks, as the browser reads and writes them
│        └─ routes/                (auth)/auth · actor · api/me · api/profile ·
│                                  api/courses/visit · api/courses/[courseid]/locks · version
├─ course/
│  ├─ model/ · types/ · rules/     shared course model and contract
│  └─ generator/                   authoring/ · site/
├─ platform/
│  ├─ app-config/                  the environment contract, Vite and SvelteKit configuration
│  ├─ i18n/                        message catalogues in six languages, and `t()`
│  ├─ identity/                    who is asking: the Actor every package speaks of
│  ├─ logger/                      structured logs and the request logger
│  ├─ privacy/                     what each table holds about a person, and why
│  ├─ rbac/                        roles, permissions and which content is locked
│  ├─ runes/                       the current course, page, reader and locks, shared across the UI
│  └─ runtime/                     the server's clock, and the build identity GET /version answers
├─ services/
│  ├─ community/                   the browser's anonymous database client, and nothing else
│  ├─ course/                      load, look up and convert course pages
│  ├─ data/                        the only way browser code reaches the server's data routes
│  └─ identity/                    connect/ (the signed-in reader, in the browser) · sveltekit/ (Better Auth)
└─ ui/
   ├─ accessibility/ · themes/
   ├─ components/src/              content/ · layout/ · structure/
   ├─ navigation/                  + Educator Control · the profile menu
   └─ primitives/                  + MenuItem · ToastProvider

operate/supabase/                  migrations, and the local stack `pnpm db:up` starts
tests/security/                    the route matrix, and the database, course host and stand-ins it runs on
tests/e2e/signed-in/               the lock journey in two browsers, and the built bundle's secrets
```

The server boundary has rules of its own, in `.dependency-cruiser.cjs`: nothing a browser loads may reach a server module or `$app/env/private`; a database client is made in `services/community` and the reader's `lib/server` only; Better Auth is imported only by `services/identity/sveltekit`. `platform/` still imports no service: upstream's rbac package imports two services for its lock store, and here the app hands it the store instead. The requirements are Rules 0030 to 0043 in `tests/bdd/features/{identity,access,data,locks}.feature`.

## Release it

As on rung 6: one version, at the root, a `CHANGELOG.md`, the reader built once and shipped as an
archive with a manifest, the browser tests run against that archive, and the stored preferences
and message keys in the contract. What is new is a server and a database, and with them three
things a deployment depends on: the variables it sets, the migrations its database has run, and
the routes the server answers.

```bash
pnpm release:check    # pnpm check, then: version, changelog, licence, privacy, the bump, the environment and the gates
pnpm release:pack     # the demo site, the schema, the built server with its manifest, notes and SHA256SUMS
pnpm release:verify   # the browser tests, axe and sign-in included, against the server started from its archive
pnpm release:record   # after a release, on its tag: write reports/released/ and commit it
```

The variables in `src/platform/app-config/src/env-contract.js` are part of what the version
promises: a variable a deployment must now set, or one removed or renamed, needs a major release;
a new optional one a minor. `release:check` also refuses if `.env.example` does not name every
variable, or the code reads one the contract does not declare. A migration the last release
recorded may never be edited, and a new one that drops, renames or narrows what the previous
release uses needs a major release, because during a roll-out, or after a roll-back, the previous
release runs on the migrated database. `GET /version` answers the version, the commit and the
build date; nothing else does. The details are in [docs/the-release.md](docs/the-release.md).

**Exercise.** On a branch, run `pnpm release:record`, then set the version to 1.1.0 with a
changelog section to match. Add a migration that renames `sentiment` in `tutors-connect-users` to
`mood`, and run `node tools/release/check.ts`. Which release still running would break, and how?
Now write the change the safe way, in two releases: one migration that adds `mood` beside
`sentiment`, and a later one that drops `sentiment`. Which version does each need? Discard the
branch when you are done.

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
- **Rungs 8–10:** add live learning objects, quality tooling, and the remaining applications and operations, among them `services/time` and `platform/metrics`.

For the detailed staged plan and each rung's boundaries, see [docs/the-ladder.md](../docs/the-ladder.md).
