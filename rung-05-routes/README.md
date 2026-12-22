# Rung 5 — Every card navigates

Rung 5 makes every card a link. The reader gains a typed route for each kind of page a card can lead to (topic, lab, note, tutorial, talk, panel talk, video and wall), finds each page by looking its whole URL up in the course, as the real reader does, and draws it with the mono-repo's three layers of components. The course a reader chooses travels in the URL, so following a link cannot lose it. See [docs/the-routes.md](docs/the-routes.md).

Architecture, with C4 and sequence diagrams, the workspace rules and the design decisions: [docs/architecture.md](docs/architecture.md).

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
pnpm dev                   # build the fixture course, then serve on :5173
pnpm check                 # type, architecture, dead-code and test checks
```

The minimal fixture course is the default; `/` opens it at `/course/localhost:5173`. To open another published course, pass the URL of its `tutors.json` document:

```text
http://localhost:5173/?course=https%3A%2F%2Fexample.org%2Fcourse%2Ftutors.json
http://localhost:5173/?course=/demo-course/tutors.json     the demo fixture, served beside the reader
```

The reader loads the course and moves to the course's own URL, `/course/example.org%2Fcourse`. From there the course id is part of every link, so a reader can follow cards, reload any page or share its URL and stay in that course. An id alone means https, except for `localhost` or an IP address.

The course host must allow browser requests from the reader's origin (CORS). Asset URLs resolve against the course's own address, so images and other resources stay on the course host.

```bash
pnpm test:e2e              # build, serve and drive the reader in Chromium
```

## Learn

[`learn/`](learn/) is a small Tutors course about this rung: what it adds and why, a tour of the code, and the ideas behind it (URLs as an interface, component layers and shared page state, testing what you ship). `pnpm learn:build` validates it with the rung's own `tutors validate`, then builds it into `learn/html/` and `learn/json/tutors.json`; neither is committed. `pnpm learn` does the same, then opens the course in this rung's reader. `tests/unit/learn.test.ts` holds that it validates and builds with exactly two topics.

## Rung 5 source layout

```text
src/
├─ apps/
│  ├─ cli/                         CLI composition root
│  └─ reader/                      SvelteKit reader: a typed route per kind of page
├─ course/
│  ├─ model/ · types/ · rules/     shared course model and contract
│  └─ generator/
│     ├─ authoring/                course folders → Course and tutors.json
│     └─ site/                     Course → static HTML
├─ platform/
│  └─ runes/                       the current course, page and lab step, shared across the UI
├─ services/
│  └─ course/                      load, look up and convert course pages; markdown, Marp, Mermaid
└─ ui/
   ├─ components/src/
   │  └─ content/ · layout/ · structure/
   ├─ navigation/                  shell, top bar, breadcrumbs, footer
   ├─ primitives/                  icons, images, error page, sanitize
   └─ themes/                      Skeleton and Tutors theme styles
```

The reader composes the course service and the UI packages. UI imports point one way, components → navigation → primitives, and nothing under `services/` or `platform/` imports UI; dependency-cruiser enforces each arrow. The CLI composes the course model, rules and generator. Browser-safe package checks keep the file-system generator away from the reader.

## Release it

As on rung 4: one version, at the root, a `CHANGELOG.md`, and the reader built once and shipped
as an archive with a manifest. Two things are new. The browser tests can run against that
archive, and the reader's URLs are part of what the version promises:

```bash
pnpm release:check    # pnpm check, then: version, changelog, licence, privacy, and is the bump big enough?
pnpm release:pack     # the demo site, the schema, the built reader with its manifest, notes and SHA256SUMS
pnpm release:verify   # the browser tests, against release-artefacts/tutors-rung-05-reader-<version>.zip
pnpm release:record   # after a release, on its tag: write reports/released/ and commit it
```

`release:verify` checks the archive against `SHA256SUMS`, unpacks it and serves it with
`tools/release/serve.ts`, a file server in Node's standard library that answers an unknown path
with `200.html`, as a static host does. The Playwright tests then run against it unchanged:
`TUTORS_E2E_ARTEFACT` tells `playwright.config.ts` to serve those files instead of building. It
needs a browser, so it is not part of `release:check`. The reader's routes are read from the route
folders and recorded with each release: a route removed or reshaped needs a major release, a new
one a minor. The details are in [docs/the-release.md](docs/the-release.md).

**Exercise.** On a branch, run `pnpm release:record`, then set the version to 1.1.0 with a
changelog section to match. Rename the folder `src/apps/reader/src/routes/(course-reader)/wall/[type]`
to `[kind]` and run `node tools/release/check.ts`: nothing is refused, because no URL changed. Now
rename `wall` to `walls` and check again. Who had a link to a wall, and what would a redirect from
the old URL cost? Discard the branch when you are done.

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
- **Rungs 6–10:** add themes, settings and the course tree, accounts and data, live learning objects, quality tooling, and the remaining applications and operations.

For the detailed staged plan and each rung's boundaries, see [docs/the-ladder.md](../docs/the-ladder.md).
