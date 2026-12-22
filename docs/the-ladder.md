# The Tutors Ladder — a proposal for review

> **Status.** Rungs 1–9 are implemented. Rung-10 establishes the target structure: `apps/`, `course/`,
> `ui/`, `services/` and `platform/` under `src/`. This proposal brings each earlier rung into
> that same shape, adding areas and packages only when needed. Rung 10 is the implementation
> itself: the mono-repo, regenerated from its `main`, passing its own `pnpm check`.


## What it is

A separate repository, `tutors-ladder-repo`, as a learning resource. At the top level it is a
series of folders, each one **a complete Tutors mono repo in its own right** — a rung. You
climb from a single Node program to the real repository, one comprehensible step at a time.

```
tutors-ladder-repo/
├─ rung-01-static-site/     a complete, runnable repo — install, run, test
├─ rung-02-course-format/   a complete, runnable repo — one theme bigger
└─ …
```

**Audience:** developers who already publish Tutors courses but have never been under the hood
of the SDK, and who might become contributors. They know what a `talk-` folder is. They do not
know what `ui-navigators` is for.

Each rung has one identifiable theme, answers a question the rung below left open, and ends on
a tension the next rung resolves.

Every rung uses the revised target vocabulary: **level 1 names the project areas, and level 2
names the packages within each area.** A rung adds only the areas and packages its capabilities
need, so learners keep the same map as they climb.

---

## The ten rungs at a glance

| | Theme | What arrives | New concepts |
|---|---|---|---|
| **1** | A course is a folder, and here is the program that reads it | `apps/cli` · `course/{model,generator}` | course model · generation pipeline · composition root · dependency direction |
| **2** | The course format becomes a contract | `course/{types,rules}` · generated JSON Schema · contract tests | serialization boundary · schema generation · rule codes · golden output |
| **3** | A workspace, and boundaries that earn it | packages under `apps/` and `course/` · architecture reports | workspace protocol · package surfaces · dead-code gate · Gherkin |
| **4** | Skeleton and the course home page | `apps/reader` · `services/course` · minimal `ui/` | SvelteKit · client rendering · Skeleton/Tailwind · shared course loading |
| **5** | Every card navigates | typed routes · expanded `ui/{primitives,components,navigation}` · `platform/runes` | route lookup · component layers · shared page state · route coverage |
| **6** | Theming, settings, tree and calendar | `ui/{themes,accessibility}` · expanded navigation · `platform/i18n` | design tokens · persisted preferences · message catalogues · accessible navigation |
| **7** | An account, server and database | `platform/{app-config,identity,logger,privacy,rbac,runtime}` · `services/{identity,data,community}` · Supabase | authentication · authorization · RLS · server/client boundary |
| **8** | Live and dynamic learning objects | `services/community/realtime` · `apps/live` · quiz/notebook/whiteboard | realtime · presence · optimistic updates · dynamic learning objects |
| **9** | Assurance about the assurance | deeper `tests/` tiers and `tools/scripts/checks` | mutation/fuzz testing · ratchets · test-suite health |
| **10** | The implemented target | remaining apps, packages, operations and release infrastructure | production delivery · observability · release engineering |


The progression is organized around concepts rather than line counts. Each rung should add a
small number of genuinely new ideas; the final assurance and shipping steps may contain much more
code while introducing fewer concepts.

A standing principle: **every rung brings its own assurance.** Rung 1 already ships
dependency-cruiser, type checking and requirement-level tests. Testing is not a rung; it is a
property of every rung.

---

## Rung 1 — A course is a folder, and here is the program that reads it

**Built.** `npx tutors website` turns a course folder into a static site: one Node program, no
server, account, database or build step. The first rung teaches what a course is and how its
source becomes a website.

```text
rung-01-static-site/src/
├─ apps/
│  └─ cli/
│     ├─ main.ts                 command entry point
│     └─ tutors.ts               composition root
└─ course/
   ├─ model/                     what a course is
   └─ generator/                 read course files and emit the site
      └─ templates/              HTML layouts and components
```

The old `format/model`, `authoring/gen` and `reading/static` paths become `course/model` and
`course/generator`. The CLI that wires them belongs in `apps/cli`. Generated website templates
stay with the generator that emits them; there is no Svelte UI package yet.

Sixteen of nineteen learning-object types render. Quiz, notebook and whiteboard remain in the
course vocabulary but are deliberately not rendered. The rung has focused fixture courses,
unit and requirement tests, and dependency-cruiser rules for the layer boundaries. No empty
`ui/`, `services/` or `platform/` directories are created before they have a role.

**Leaves open:** the Course never leaves the process.


## Rung 2 — The course format becomes a contract

```text
rung-02-course-format/src/
├─ apps/cli/                      build and validate commands
└─ course/
   ├─ model/                      as rung 1
   ├─ types/                      tutors.json types and generated schema
   ├─ rules/                      course validation and V0xx findings
   └─ generator/                  as rung 1
      └─ templates/
```

`tutors build` writes `tutors.json`; `tutors validate` reports schema and course-rule findings.
A generated JSON Schema and its drift check give the serialized course a public contract, while
golden contract tests protect generator output. `tools/generate-schema.ts` appears because schema
generation now needs a home outside the product packages.

The source areas stay `apps/` and `course/`. Validation is still a CLI command, not a separate
validator application; that browser-facing app arrives at rung 10.

**Leaves open:** the CLI can import implementation details from any package, and the validator
still reaches through the generator to use course types.


## Rung 3 — A workspace, and boundaries that earn it

```text
rung-03-package-boundaries/src/
├─ apps/
│  └─ cli/                         package.json · public entry point
└─ course/
   ├─ model/                       package.json · public entry point
   ├─ types/                       package.json · public entry point + schema
   ├─ rules/                       package.json · public entry point
   └─ generator/                   package.json · public entry point

rung-03-package-boundaries/
├─ tests/architecture/             boundary and public-surface checks
├─ tools/                          schema generation · API-surface reports
├─ reports/                        checked-in package surfaces
└─ pnpm-workspace.yaml
```

The files move into workspace packages without changing the source-area names. Each package
has a public entry point; deep imports, dependency direction, API drift and dead code have gates.
The workspace glob is `src/**`, so later packages can be added in `apps`, `course`, `ui`,
`services` or `platform` without inventing a new root layout. Gherkin feature files tie
requirements to their tests here; the EARS audit arrived at rung 9.

**Leaves open:** there is still no browser in which to see a course.


## Rung 4 — Skeleton and the course home page

**Built.** This is the first browser rung: a client-rendered SvelteKit reader, styled with
Tailwind, Skeleton and the minimal Tutors styles and components needed for the course home page.
It can load different courses. Cards deliberately stop there; typed routes arrive in rung 5.

```text
rung-04-reader-shell/src/
├─ apps/
│  ├─ cli/                         existing CLI package
│  └─ reader/                      SvelteKit app; `/` is its only course route
├─ course/
│  ├─ model/ · types/ · rules/     existing course packages
│  └─ generator/                   existing static-site generator
├─ services/
│  └─ course/                      fetch and prepare tutors.json for the reader
└─ ui/
   ├─ primitives/                  the required Icon and Image components
   ├─ components/                  title card and course-home cards
   ├─ navigation/                  shell and essential navigator
   └─ themes/                      style tokens needed for the mono-repo look
```

The browser app uses `services/course` rather than owning course fetching. The UI packages are
trimmed to what the home page needs, but already live at their final `ui/` paths. Component and
browser tests cover both fixture courses and verify that the Skeleton/Tailwind styles load.

**Leaves open:** the home-page cards are dead ends. Rung 5 adds typed routes and the full
component framework.

Building the browser also exposed three route and asset constraints that rung 5 keeps as tests:
`lo.route` is not unique, the generator and reader do not expose exactly the same page set, and
`{{COURSEURL}}` must resolve to the course host for loaded assets. Those are format and routing
contracts, not reasons to put browser code under a different source area.


## Rung 5 — Every card navigates

**Built.** Every card is a link, and the reader has a typed route for each kind of page a card
can lead to. See `rung-05-routes/docs/the-routes.md`.

```text
rung-05-routes/src/
├─ apps/reader/                    typed `(course-reader)` routes by learning-object kind
├─ platform/runes/                 the current course, page and lab step
├─ services/course/                load, look up and convert pages; markdown, Marp, Mermaid
└─ ui/
   ├─ primitives/                  icons, images, error page and `sanitize`
   ├─ components/src/
   │  ├─ content/                   Note · Video · Podcast · lab/ · talk/
   │  ├─ layout/                    cards, panels, units and walls
   │  └─ structure/                 Composite and learning-object context
   └─ navigation/                  shell, top bar, breadcrumbs and footer
```

The package layers follow the final layout: `components` → `navigation` → `primitives`, with
services and platform state importing no UI, and dependency-cruiser enforcing each arrow. A
URL is `/<kind>/<course id>/<path>`, and the page is found by looking the whole path up in the
course, as the real reader does. Units share their topic's route; topics are found in an index
of their own, so a unit never hides its topic and is drawn inside it. The course id is the
course's address, so the course chosen with `?course=` stays in every link. A route-coverage
Rule follows every card in both fixtures and records the written exceptions: kinds drawn in
place, links out of the reader, and quiz, notebook and whiteboard, deferred until their dynamic
behaviour arrives. Course HTML goes through the lifted sanitiser, which arrives here rather than
at rung 7 because `Note` and `Lab` need it.

**Leaves open:** the reader now navigates, but its appearance is not yet customizable.


## Rung 6 — Theming, settings, tree and calendar

**Built.** The reader adapts to its reader: a theme, light or dark, a code style, a reading
width and a language, each kept in the browser and read back on start. See
`rung-06-reader-features/docs/the-preferences.md`.

```text
rung-06-reader-features/src/
├─ apps/reader/…/search/[courseid]/  the Resources page: search, type filters and the walls
├─ platform/
│  └─ i18n/                         message catalogues in six languages, and `t()`
└─ ui/
   ├─ themes/                       theme service, icon set, type colours and theme stylesheets
   ├─ accessibility/                focus trap, announcements and reduced motion
   ├─ primitives/                   + Menu · Sidebar · LoContextTreeView · LoReference
   └─ navigation/                   + course navigation column · Preferences and its switchers ·
                                      course tree · course info · calendar · search palette
```

This completes the static reader. `platform/i18n` arrives here rather than at rung 7, with all
six of the mono-repo's languages: the preferences menu offers a language, and the labels the
reader draws come from `t()`. There is no `services/time`: the calendar is the course's own
`calendar.yaml`, which `course/model` already reads when a course loads, so the time service
waits for Tutors Time at rung 10. The course service registers no icons: upstream it imports
the UI's themes to register a course's companion icons, and here the reader does that instead,
so the area direction holds. Accessibility is checked in a browser: axe on every kind of page
in light, dark and high contrast, the keyboard through the tree, menus, sidebar and calendar,
and reduced motion.

**Leaves open:** the learner is anonymous, course data is public, and nothing is shared live.


## Rung 7 — An account, a server and a database

**Built.** A lecturer locks a topic and students stop seeing it. Every new piece serves that one
feature: someone to be somebody (GitHub sign-in through Better Auth), a role (the course's own
`educators` list), a write only the server may make, a table and a policy. See
`rung-07-auth-and-data/docs/the-server.md`, which follows one lock from the click to the policy.

```text
rung-07-auth-and-data/src/
├─ apps/reader/src/
│  ├─ hooks.server.ts · lib/server/api/  the identity handle, authorization, validation, the store
│  └─ routes/                            (auth)/ · actor · api/me · api/profile ·
│                                        api/courses/visit · api/courses/[courseid]/locks
├─ platform/
│  ├─ app-config/ · runtime/            the environment contract, configuration and the server's clock
│  ├─ identity/ · rbac/ · privacy/      who is asking, roles and locks, what is kept about a person
│  └─ logger/                           structured logs
└─ services/
   ├─ identity/                        connect/ (in the browser) · sveltekit/ (Better Auth)
   ├─ data/                            the browser's only way to the server's data routes
   └─ community/                       the anonymous database client, and nothing else

rung-07-auth-and-data/operate/supabase/                migrations and the optional local stack (`pnpm db:up`)
rung-07-auth-and-data/tests/security/                 the route matrix, a PostgREST-shaped server and the stand-ins
```

The reader gains a server (SvelteKit's Node adapter); course pages are still drawn in the browser.
Server routes decide from the verified session and the course's published `tutors.json`, never
from what a request says; the service key stays on the server; the browser's public key may read
locks and the catalogue and write nothing. `pnpm check` proves the migrations and policies on
PGlite, with no Docker and no network, and the browser tests follow the lock through two signed-in
browsers. `pnpm dev` is still anonymous and needs nothing; `pnpm dev:signed-in` uses the
mono-repo's stand-in GitHub.

`platform/i18n` came at rung 6. `platform/metrics` moved to rung 10 with the rest of
observability: this rung logs, and nothing more, so it stays one idea. The lock is a teaching aid,
not access control: `tutors.json` is public, and upstream, like the ladder, hides locked content
in the browser only.

**Leaves open:** two people on the same page cannot see each other, and a new lock reaches a
student only when their reader next reads the course.


## Rung 8 — Live and dynamic learning objects

Implemented. The three kinds deferred since rung 1 render, and the reader learns who else is
here. The requirements are Rules 0044 to 0063; `rung-08-live/docs/the-ports.md` follows the port, its
adapters and the optimistic updates through the code.

```text
rung-08-live/src/
├─ apps/
│  ├─ live/                         Tutors Live: who is reading what, now
│  └─ reader/…                      quiz · notebook · whiteboard pages, api/presence ·
│                                   api/live/activity · api/whiteboard
├─ course/
│  └─ quiz/                         quiz scoring (the format itself is in course/rules/quiz)
├─ services/
│  └─ community/                    presence and Live's feed
│     ├─ realtime/                  the Realtime port and its budgeted gateway
│     └─ realtime-supabase/         the Supabase adapter
└─ ui/components/src/
   ├─ content/quiz/ · notebook/ · whiteboard/
   └─ time/                         only the cards Tutors Live shows
```

Every lower layer now knows the three kinds: folder typing, the builder, `tutors.json` and its
schema, the course rules (V013 and V014 for quizzes) and the static site, which, as upstream,
writes no page for them. Realtime is a port: pages reach it only through a gateway that holds a
rate budget, a channel ceiling and jittered rejoin, in front of a Supabase adapter, an offline
adapter for when nothing is configured, and an in-memory adapter the tests drive. There is no
local broker, upstream or here; two browsers interact over Realtime only with a Supabase project,
and the browser tests follow the stored path instead. A failed lock change rolls back and says so;
a failed whiteboard save keeps the drawing and says so. Tutors Live is built from the same
packages as the reader and imports none of it, which a layer rule enforces.

**Leaves open:** the product works, but the growing assurance system needs its own review.


## Rung 9 — Assurance about the assurance

```text
rung-09-testing-the-tests/
├─ tests/    + fuzz · generator · conformance · performance · suite-health · a11y · worked-failures
├─ tools/scripts/checks/            the scripts that judge the suite
└─ reports/                         floors, budgets and known findings, each of which only tightens
```

Testing has existed on every rung; this one tests the tests, and changes no product code: `src/` is
rung 8's, and a committed manifest of content hashes proves it. Mutation testing asks whether a test
would fail if the code were wrong; seeded property tests try inputs nobody wrote down; the EARS audit
holds every Rule to one well-formed sentence; suite health finds skipped, focused, empty and
uncollected tests; coverage floors, a generator corpus, a bundle budget and an accessibility sweep
over every kind of page each catch a different way to get worse. Every number they compare with is
in `reports/`, and a check refuses one loosened. Each gate has a worked failure that is run, not
just written down. `pnpm check` stays quick; mutation and fuzzing run under `pnpm check:deep`.
See `rung-09-testing-the-tests/docs/the-assurance.md`.

**Leaves open:** Lighthouse, load, container and release checks need something to deploy, so they
are rung 10's.


## Rung 10 — The implemented target

Rung 10 is the real mono-repo. It is regenerated from one commit of
[tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo)'s `main` (currently `5042b993`)
with `git archive`, so `src/` is the mono-repo's byte for byte, and it provides the target
structure for the earlier rungs. The tree below shows its `src/` layout; generated files,
`node_modules` and package internals are omitted.

```text
rung-10-target/src/
├─ apps/
│  ├─ cli/                            the tutors program
│  │  └─ npm/tutors/                  its npm package
│  ├─ reader/ · catalogue/ · validator/ · live/ · time/
├─ course/
│  ├─ creation/ · model/ · quiz/ · rules/ · types/
│  └─ generator/
│     ├─ tutors/
│     └─ tutors-lite/
├─ ui/
│  ├─ accessibility/ · navigation/ · primitives/ · themes/ · tours/
│  └─ components/src/
│     ├─ content/ · layout/ · structure/ · time/ · validation/
├─ services/
│  ├─ community/                  realtime/ · realtime-supabase/
│  ├─ course/ · data/ · time/
│  └─ identity/                   connect/ · sveltekit/
└─ platform/
   ├─ app-config/ · identity/ · i18n/ · logger/ · metrics/
   ├─ privacy/ · rbac/ · runes/ · runtime/
```

The root also contains `tests/`, `tools/`, `reports/`, `release/`, `operate/`, the mono-repo's
documentation and its `.github/` workflows, which run upstream and are inert inside the ladder.
`course/` brings together the course model, formats, rules and authoring tools. `ui/` holds client
components and visual systems; `services/` contains feature and integration services; `platform/`
holds cross-cutting runtime capabilities; `apps/` contains the CLI and user-facing applications.
The proposal above stages these same areas from rung 1 onward. Rung 10 adds the remaining
applications and operations required to ship the complete system, among them `services/time`,
which the plan once placed at rung 6: it serves Tutors Time, and the reader's calendar needs only
the course's own `calendar.yaml`. Rung 10 also brings `platform/metrics`, which the plan once placed at
rung 7: metrics, error reporting and their transport arrive with the deployment that reads them.

Its `pnpm check` is the mono-repo's CI job "Build & Test", step for step: builds, types in all five
apps, API surface reports, lint, knip, the portability ratchet, every Vitest suite with coverage and
its floors (the layer rules among them), and the fuzz tests. One test is left out because it needs
the repository's root to be the git root. The gates that need Docker, the network or a pull
request run only in the mono-repo; the rung's README lists them, and says how to regenerate the
rung.


## What the trees revealed

The revised target settles the folder vocabulary before the later rungs are built. Every rung
uses the same five top-level source areas—`apps`, `course`, `ui`, `services` and `platform`—and
adds level-two packages only when the rung needs them. This avoids teaching a temporary layout
that has to be unlearned at rung 10.

Three placement rules guide the progression:

1. **Applications and composition roots live under `apps/`.** The CLI is the composition root
   at rung 1; the reader and later applications join it as they are introduced.
2. **Course-authoring and course-format code live under `course/`.** The old `format` and
   `authoring` areas are unified here; generated website output remains part of the generator.
3. **Reusable client UI, feature services and cross-cutting runtime code stay distinct.**
   Components and themes live under `ui/`, course/community/data/time capabilities under
   `services/`, and shared platform concerns under `platform/`.

The five source areas also address the earlier concern that `reading/` would grow too broad:
reader and catalogue are applications, visual components are UI, and their data/service needs
have explicit homes. Nested packages are used only where they clarify a real subdomain, such as
`services/community/realtime` or `services/identity/connect` in the implemented target.


## Open questions — where a second opinion would help

1. **Rung 7 may still be overloaded.** As planned it introduced localization, logging, metrics,
   authentication, authorization, server boundaries, database access and migrations. As built,
   localization came at rung 6 and metrics moved to rung 10, and one feature (a content lock)
   decides what the rest includes. Is that enough, or should identity and persistence still be
   two rungs?

2. **Is rung 9 in the right place?** A contributor who has climbed to rung 8 can already change
   the reader; they may not need mutation testing before shipping. As built, rung 9 changes no
   product code, so it could be read after rung 10 as easily as before it. Should assurance remain
   rung 9, move after rung 10, or become an optional branch?

3. **Does the browser arrive at the right time?** Rung 4 gives learners a styled page after the
   model, format and workspace boundaries exist. Rungs 5 and 6 then build navigation and a
   complete static reader. Is that a useful progression for the audience?

4. **Are rungs 2 and 3 substantial enough?** They remain the smallest steps and are partly
   infrastructure. Does the schema contract followed by workspace boundaries provide enough
   visible capability before the browser arrives?
