# The Tutors Ladder — a proposal for review

> **Status.** Rungs 1–4 are built and green. Rungs 4–6 were restructured after review (2026-12):
> the browser now arrives in three steps — Skeleton and the course home page, typed routes and the
> component framework, then theming, settings and the deeper navigators — and rung 4 has been
> rebuilt to that shape. Rungs 5–10 remain a proposal, open for comment. The open questions at the
> end are the ones where a second opinion changes what gets built.

## What it is

A separate repository, `tutors-ladder-repo`, as a learning resource. At the top level it is a
series of folders, each one **a complete Tutors mono repo in its own right** — a rung. You
climb from a single Node program to the real repository, one comprehensible step at a time.

```
tutors-ladder-repo/
├─ rung-1/     a complete, runnable repo — install, run, test
├─ rung-2/     a complete, runnable repo — one theme bigger
└─ …
```

**Audience:** developers who already publish Tutors courses but have never been under the hood
of the SDK, and who might become contributors. They know what a `talk-` folder is. They do not
know what `ui-navigators` is for.

Each rung has one identifiable theme, answers a question the rung below left open, and ends on
a tension the next rung resolves.

Every rung is laid out according to `docs/REPO-STRUCTURE-PROPOSAL.md`: **level 1 names the
concerns of the project, level 2 names the architecture within each concern.** The ladder is
therefore also a stress test of that proposal — see *What the trees revealed* at the end.

---

## The ten rungs at a glance

| | Theme | What arrives | New concepts | ~size |
|---|---|---|---|---|
| **1** | A course is a folder, and here is the program that reads it | `src/{format,authoring,reading}` · `tests/` · `docs/` | folder-typing · layered source · composition root · enforced architecture · requirements as test titles | 3.3k |
| **2** | The format is the product | `format/{schema,rules}` · `tests/contract` · `tools/` | serialisation boundary · generated artefact + drift gate · golden testing · rule codes | 4.5k |
| **3** | A workspace, and the boundaries that earn it | a `package.json` per level-2 folder · `tests/architecture` · `reports/` | workspace protocol · public surface as an artefact · dead-code gate · the Gherkin runner | 5k |
| **4** | Skeleton, a shell, and the course home page | `reading/reader` (Tailwind + Skeleton, as in mono `app.css`) · `tests/{component,e2e}` | a framework · a build step · Tailwind/Skeleton wiring · an app shell · client rendering — but only the `/` route | 5k |
| **5** | Every card navigates: typed routes + the component framework | `(course-reader)/<kind>/[courseid]/[...loid]` · `reading/ui/{primitives,navigators,components}` (lifted from mono, trimmed) | typed file-based routing · id-chain navigation · layered component libraries · route-coverage e2e | 9k |
| **6** | Theming, settings, tree + calendar — a course, rendered | `reading/themes` · `ui-navigators/layout/*Switcher` · course-tree + calendar navigators | design tokens in use · settings that persist · first state that outlives a page · a11y themes as a gate | 11k |
| **7** | Platform, an account, a server, a database | `platform/{i18n,logger,metrics,identity,rbac,privacy}` · `operate/supabase` · `tests/security` | localisation (rung 6's hardcoded strings become `t()`) · structured logging · authn vs authz · row-level security · migrations as code · secrets · the server/client split | 17k |
| **8** | Live, and the three objects that needed all of it | `src/community/` — the fourth concern | channels and presence · optimistic UI · ordering and conflict · the second app | 22k |
| **9** | Assurance about the assurance | eight more `tests/` tiers · `tests/checks` | ratchets and floors · mutation score · fuzz testing · test tiering · meta-tests | ~45k |
| **10** | Shipping it | `operate/{deploy,services,observability,release}` · the last three apps | containers · orchestration · SLOs · release engineering · supply-chain attestation | ~96k |

Sizes are indicative lines of TypeScript and Svelte, cumulative. Measured against the real
repository (2026-12): ~36,700 lines of product across 38 pnpm workspace packages and 5 apps,
~51,700 in `tests/`, ~14,600 in `scripts/`. That is a 24× span over nine steps — about 1.42× per rung, gentle enough that
**line count is not the constraint. New concepts are.** Each rung is budgeted at four to six
genuinely new ideas; rungs 9 and 10 are enormous in lines and narrow in concepts, which is why
they fit.

A standing principle: **every rung brings its own assurance.** Rung 1 already ships
dependency-cruiser, type checking and requirement-level tests. Testing is not a rung; it is a
property of every rung.

---

## Rung 1 — A course is a folder, and here is the program that reads it

**Built and green.** Rungs 1–3 exist; from rung 4 down is the restructured proposal.

`npx tutors website` — a course folder becomes a static site. One command, no server, no
account, no database, no build step. ~2,900 lines of real TypeScript lifted from the SDK,
running on Node's native type stripping.

```
rung-1/
├─ src/
│  ├─ format/model/           what a course IS      1,528 lines · imports nothing
│  ├─ authoring/gen/          markdown → Course       843 lines
│  ├─ reading/static/         Course → website        529 lines
│  ├─ tutors.ts               the composition root
│  └─ main.ts                 the command
├─ tests/
│  ├─ unit/                   folder typing, parsing, pictures
│  ├─ bdd/                    six requirements, as the titles of the tests that prove them
│  └─ fixtures/               minimal-course, demo-course
├─ docs/the-format.md
├─ .dependency-cruiser.cjs    the arrows above, as rules
└─ package.json · tsconfig.json · vitest.config.ts · pnpm-workspace.yaml
```

`authoring/` has never heard of HTML. `reading/` cannot read a `.md` file. Enforced by
dependency-cruiser, not by convention — and it found a real import cycle in the SDK model the
first time it ran.

Sixteen of the nineteen learning-object types render. `quiz`, `notebook` and `whiteboard` are
deliberately absent and stay in the vocabulary, so the rung is a true subset of the real model
rather than a fork of it. Two purpose-built fixture courses, after `tutors-starter` and
`layout-reference-course`.

No `operate/`, no `tools/`, no workspace — **a directory appears on the rung that earns it.**

**Leaves open:** the Course never leaves the process.

---

## Rung 2 — The format is the product

```
tutors build      → tutors.json          the Course leaves the process
tutors validate   → findings on stderr   the course is checked, not rendered
```

```
rung-2/
├─ src/
│  ├─ format/
│  │  ├─ model/               as rung 1
│  │  ├─ schema/           ←  tutors.json's shape, generated from model/
│  │  └─ rules/            ←  the V0xx course rules
│  ├─ authoring/gen/
│  ├─ reading/static/
│  ├─ tutors.ts · main.ts
├─ tests/
│  ├─ unit/ · bdd/ · fixtures/
│  └─ contract/            ←  a golden tutors.json per fixture course
├─ tools/                  ←  generate-schema.ts
└─ docs/
```

- **`tutors.json`** — the serialisation boundary. `format/` acquires a public shape, and grows
  from one level-2 folder to three.
- **A JSON Schema generated from the TypeScript types**, committed, with a gate that fails when
  it goes stale. First encounter with generated code you check in, and why that needs a drift
  check. It earns `tools/`.
- **`tutors validate`** — schema conformance plus six or eight real course rules with their
  real `V0xx` codes.
- **Contract tests** — the generator cannot change its output by accident.

*Still one Node program, no framework — a small step that establishes the idea everything above
depends on: the format is the product, and the static site is merely its first consumer. The
reader cannot exist before `tutors.json` does.*

**Leaves open:** the validator imports the whole generator just to reach the model.

###### Rung 3 — A workspace, and the boundaries that earn it1

```
rung-3/
├─ src/                       every level-2 folder is now a package
│  ├─ format/
│  │  ├─ model/      package.json · index.ts
│  │  ├─ schema/     package.json · index.ts
│  │  └─ rules/      package.json · index.ts
│  ├─ authoring/
│  │  └─ gen/        package.json · index.ts
│  ├─ reading/
│  │  └─ static/     package.json · index.ts
│  └─ cli/           package.json · bin     ←  tutors.ts and main.ts become a package
├─ tests/
│  ├─ unit/ · bdd/ · contract/ · fixtures/
│  └─ architecture/        ←  no deep imports, no surface drift
├─ tools/            generate-schema.ts · api-surface.ts
├─ reports/          ←  each package's public surface, checked in
└─ pnpm-workspace.yaml    packages: ["src/*/*"]
```

Mostly code *moved*, which makes room for the gates: one entry point per package (deep imports
fail), the api-surface report, knip for dead code.

The lesson worth carrying: dependency-cruiser keeps enforcing layers **by path, not by
package** — exactly what the real repo does with 39 packages. Packaging and architecture are
different decisions.

This is also where **`vitest-cucumber` and `.feature` files land**, binding each Rule to the
test that proves it. (The EARS *audit* — the linter with its closed system list and permanent
id registry — waits for rung 9.)

## Rung 4 — Skeleton, a shell, and the course home page

**Built and green (rebuilt 2026-12).** The first version of this rung built a complete
catch-all reader with flat, unstyled components. Review split the browser into three steps
instead: this rung makes the reader *look like the real one* and render exactly one page well —
the course home page — and stops there.

```
rung-4/
├─ src/
│  ├─ format/{types,model,rules}/
│  ├─ authoring/gen/
│  ├─ reading/
│  │  ├─ static/              the rung-1 generator — still here, still passing
│  │  └─ reader/           ←  @tutors/reader: SvelteKit, adapter-static, ssr: false
│  │     ├─ src/app.css                  Tailwind 4 + Skeleton 5, as in mono apps/reader:
│  │     │                               cerberus/terminus/rose themes, @source directives
│  │     ├─ src/lib/course.ts            fetch · decorate · assetUrl (locate returns rung 5)
│  │     ├─ src/lib/components/          TutorsShell · MainNavigator (essential) · home cards
│  │     ├─ src/routes/+page.svelte      the course home page — the only route
│  │     ├─ .svelte-kit/ · build/        output — the first thing under src/ that is not source
│  │     └─ static/                      a built course, so Vite can serve one
│  └─ cli/
├─ tests/
│  ├─ … as rung 3, plus a home-page feature
│  ├─ component/           ←  happy-dom · @testing-library/svelte: shell + home
│  └─ e2e/                 ←  playwright: home renders both fixtures, Skeleton applied
├─ playwright.config.ts ←
└─ tools/ · reports/ · docs/the-browser.md ←
```

What arrives is framework and furniture, not navigation: a build step, Tailwind and Skeleton
wired the way the mono-repo wires them (the `@source` directives are how Tailwind sees classes
inside workspace packages — rung 5's packages will need them), an app shell with the essential
navigator, and `/` rendering the course home page — title card plus the deck of top-level
cards — from `tutors.json`. No server, no account, no store.

**Leaves open, deliberately:** the cards are dead ends. Clicking one goes nowhere, because
there is no other route. That visible incompleteness is this rung's tension, and rung 5 resolves
it. (The v1 shell components built here move into `ui-navigators` on rung 5; expect them to be
replaced by the lifted mono originals rather than edited.)

**What the first version produced anyway** was not a tutorial about SvelteKit. It was three
disagreements between the two readers, each invisible to the first one. The restructure does not
discard them; they become rung 5's route-design constraints, and the measurements stay committed
in tests:

1. **`lo.route` is not unique.** 12 pages and 10 distinct routes in the minimal course; 25 and
   19 in the demo course. A `unit` has no path segment of its own, so it inherits its parent
   topic's route, and `course.loIndex` — a `Map` keyed by route — silently drops the losers. A
   `github` learning object's `route` is a repository id, not a route. The generator never
   noticed because it writes folder chains, which are unique by construction. So the reader
   navigates by the **id chain** (the loader from v1 is kept for exactly this), and rung 5's
   typed routes must be built on it: a unit is reached through its parent topic's route segment
   plus its own id, never by looking a route up in `loIndex`.
2. **The two readers reach different sets of pages**, and the requirement is one-directional
   on purpose: every page the generator writes is reachable in the reader, but not the
   reverse. The reader gives a page to units and to the link kinds a static card links
   straight out of. Asymmetric requirement plus a measured gap, rather than a forced equality —
   rung 5 keeps this as its route-coverage e2e.
3. **Every asset URL is absolute with the host left as `{{COURSEURL}}`**, and the two
   consumers fill it differently. Only the end-to-end tier could find this: the markup was
   right, the href was right, and `https:///topic-01/…` resolves to the *host* `topic-01`.
   Rung 4's home-page e2e must therefore assert on *loaded* images/cards in a real browser,
   not on markup (see `rung-4/docs/the-browser.md` §3, which survives the restructure).

The new gate is `the-browser-touches-no-file-system`, and it is enforceable only because
`format/` was kept clean from rung 1 — `@tutors/model` and `@tutors/types` have no `node:`
import between them. That is rung 1's headline rule being spent, three rungs later. It is
joined by the rung's one new e2e claim: the home page is *styled* — Skeleton/Tailwind classes
resolve to real CSS in the shipped build, which is the kind of thing only a browser can prove
(a forgotten `@source` directive fails silently in every unit test).

Note the app sits at `src/reading/reader/`, not `apps/reader/` — the proposal's most
contentious claim, tested on v1 and still held there: the workspace glob `src/**` picked the
package up with no exception, and the only cost was teaching three config files that `src/`
now contains output as well as source.

## Rung 5 — Every card navigates: typed routes + the component framework

```
│  ├─ reading/
│  │  ├─ static/
│  │  ├─ ui/
│  │  │  ├─ primitives/    ←  @tutors/ui-primitives      982 lines upstream
│  │  │  ├─ navigators/    ←  @tutors/ui-navigators     1,944
│  │  │  └─ components/    ←  @tutors/ui-components     2,983
│  │  └─ reader/              routes only, plus the course loader
│  │     └─ src/routes/(course-reader)/<kind>/[courseid]/[...loid]/+page.svelte
├─ tests/
│  ├─ component/   ←  per ui package, not just the app
│  └─ e2e/         ←  route coverage: every card in both fixtures reaches a page
```

Rung 4's dead cards are the problem statement. This rung gives the home page somewhere to go:
the mono reader's own route shape — one file-based route per learning-object kind (`topic`,
`lab`, `talk`, `video`, `note`, `tutorial`, `wall`, `paneltalk`, `calendar`, …), each carrying
`[courseid]` and a catch-all id chain — for every *static* kind. The dynamic kinds (quiz,
notebook, whiteboard) have no route yet; they arrive on rung 8 with the machinery they need.
External kinds (`web`, `github`, `archive`, `panelvideo`) keep the static site's behaviour: the
card links straight out, and the asymmetric requirement from rung 4 (finding 2) records the
difference instead of hiding it.

Routes this thin are only possible because the rendering weight moves into the component
framework, lifted from the mono-repo as three workspace packages under `reading/ui/` —
primitives, navigators, components — trimmed of everything that needs an account, a server or
a live object (the time views, the connect/community-bound pieces, quiz/notebook/whiteboard).
The layers are enforced the way `format/authoring/reading` already is:
`components → navigators → primitives`, reader above all three, and no package reaches
upwards. The course loader the components render from (fetch `tutors.json`, locate by id chain,
render markdown/lab steps) lifts with them in trimmed form — upstream it is `@tutors/course`
(~1,800 lines); here it arrives only as far as static rendering needs.

**Leaves open:** the course renders, but it looks one way. All three Skeleton themes are
imported and none is switchable; there are no settings, and the secondary navigation is still
the thin bar from rung 4. No course tree, no calendar.

## Rung 6 — Theming, settings, tree + calendar: a course, rendered

```
│  ├─ reading/
│  │  ├─ static/ · ui/ · reader/
│  │  ├─ themes/           ←  @tutors/themes   812 lines upstream: service, icon sets, styles
│  │  └─ ui/navigators/layout/   ←  Appearance · Theme · CardStyle · CodeTheme switchers
│  └─ (platform/ — NOT yet: i18n/logger/metrics move to rung 7)
├─ tests/
│  └─ a11y/                ←  axe + the a11y themes (dyslexia, high-contrast, reduced-motion)
```

With this rung the reader is finished as a *static* reader: a course can be rendered completely
in the browser — every static kind, through typed routes, in the mono-repo's real component
framework — and the reader can be made the reader's owner's. `@tutors/themes` lifts to
`reading/themes` (display mode, theme, icon sets, card styles, code theme, full-width reading;
the `tutors`/`classic`/`easter`/`dyslexia`/`high-contrast` styles plus reduced-motion), and the
`layout/*Switcher` components from `ui-navigators` wire it to the shell. Settings persist
(localStorage, under the mono-repo's own keys) — which makes this the first rung where state
outlives a page, and the state is deliberately small: preferences, not course data. The course
itself is still fetched per session by the rung-5 loader; the old "course store / data layer"
rung this replaces is absorbed into rungs 5–6, because lifting the mono components dragged
their loader with them.

The additional navigators land here too: the **course tree** (`CourseNavigation` /
`LoContextTree` — every learning object, current page highlighted; upstream it can hide
RBAC-locked items, here there is nothing locked, so it shows all) and the **calendar**
(upstream `Calendar.svelte` agenda of weeks and assessments, behind a navigator button and as
the `calendar` learning object's own page). Both arrive with their mono dependencies trimmed:
the calendar's `t()` string calls become plain English literals, because localisation is
rung 7's `platform/i18n` (2,903 lines upstream) — at rung 6 the strings are hardcoded and
honestly so. Accessibility becomes a gate here rather than a hope, because the a11y themes
exist to be tested: axe in component tests, keyboard paths in e2e, reduced-motion honoured.

**Leaves open:** everything is still anonymous and local, and nothing is remembered about the
*learner* — only about the reader's appearance. There is no account, no server, no database,
no live presence, and no dynamic learning object. That is rung 7's problem.

## Rung 7 — Platform, an account, a server, a database

```
│  └─ platform/
│     ├─ i18n/                 ←  2,903 upstream — larger than the whole rung-1 generator;
│     │                          rung 6's hardcoded strings become t(), LanguageSwitcher arrives
│     ├─ logger/               ←  904 upstream
│     ├─ metrics/              ←  137 upstream
│     ├─ identity/             ←  better-auth, sessions, hooks.server.ts
│     ├─ rbac/                 ←  402 upstream — the course tree starts hiding locked items
│     └─ privacy/              ←  87
├─ operate/                    ←  earned
│  └─ supabase/
│     └─ migrations/           nine SQL files upstream today
├─ tests/
│  └─ security/               ←
└─ .env.example
```

The cross-cutting platform the old rung 6 proposed (`i18n`, `logger`, `metrics`) lands here
instead — it is most itself wrapped around a server — together with the first migration, the
first RLS policy, the first secret. The app stops being static. (On the mono-repo today
`platform/` is still spread across `packages/svelte/utils/*` and the jsr identity/realtime
contracts; the ladder keeps the proposal's name for the concern, not the mono-repo's path.)

**This is the second cliff and the one place the ten-rung budget strains** — see the open
questions.

## Rung 8 — Live, and the three objects that needed all of it

```
│  ├─ format/model/           gains quiz, notebook, whiteboard — the vocabulary catches up
│  ├─ reading/ui/components/  gains Quiz, Notebook, Whiteboard
│  └─ community/           ←  the fourth concern finally appears
│     ├─ realtime/            presence over Supabase channels
│     ├─ connect/             660 upstream
│     └─ live/                the live dashboard — the second app
```

Seven rungs of payoff: the three learning objects rung 1 named as missing, and the point where
the reader stops being a document viewer.

## Rung 9 — Assurance about the assurance

```
├─ tests/
│  ├─ unit/ · bdd/ · contract/ · component/ · e2e/ · a11y/ · architecture/
│  ├─ security/ · fixtures/
│  ├─ conformance/         ←  the validate-corpus
│  ├─ fuzz/                ←
│  ├─ generator/           ←
│  ├─ mutation/            ←  Stryker, with floors
│  ├─ performance/         ←  budgets and Lighthouse
│  ├─ suite-health/        ←  tests about the test suite
│  └─ checks/              ←  the 38 gates
└─ reports/                   baselines, ratchets, floors
```

Not "tests arrive" — tests arrive on every rung. This is the meta layer, plus the EARS audit
that rung 3 deferred.

Where `checks/` lives is proposal open question 1 — `tests/` or `tools/`. This rung answers it
by use rather than by argument.

## Rung 10 — Shipping it

```
rung-10/                     = tutors-mono-repo
├─ src/
│  ├─ format/      model/ · schema/ · rules/ · validator/        ←  the validator app
│  ├─ authoring/   gen/ · cli/
│  ├─ reading/     static/ · ui/ · themes/ · reader/ · catalogue/   ←
│  ├─ community/   realtime/ · connect/ · live/ · time/          ←  the time dashboard
│  └─ platform/    i18n/ · logger/ · metrics/ · identity/ · rbac/ · privacy/
├─ docs/
├─ tests/
├─ operate/        supabase/ · deploy/ · services/ · observability/ · release/
│                  Dockerfile · compose.yaml          87 files upstream
└─ tools/          generators · api-surface · release
```

SLOs and alerting, the release harness, deploy pins, changelog generation, OpenVEX — plus the
three remaining apps, each landing in the concern it belongs to.

Now it is the repository.

---

## What the trees revealed

Laying all ten rungs out against `REPO-STRUCTURE-PROPOSAL.md` turned up three things the
proposal did not answer. Building rung 3 settled the first — a question stops being a matter
of taste once something has to live in the structure and a gate goes red. The other two are
still open, and are worth settling in the proposal rather than here.

**1. There was no home for the composition root — now settled.** Rung 1 has `src/tutors.ts`,
the sixty lines that know about both `authoring/` and `reading/` when nothing else does. It is
not one of the four concerns; it is the thing that wires them. The proposal put the CLI inside
`src/authoring/`, which has a measurable price: `src/cli` imports `@tutors/static`, so
`authoring/` would import `reading/`, and `authoring-knows-no-html` — rung 1's headline gate —
would need a carve-out.

The four names are **pipeline stages**, and a composition root is not a stage; it is what
sequences them. So the rule is:

> **A composition root lives in the concern it serves. When it serves all of them, it lives at
> level 1.**

Rung 3 keeps `src/cli/` at level 1 and needs no exception anywhere: the workspace glob is
`src/**`, every gate stays absolute, and the rule also predicts the apps — `reader` and
`catalogue` each serve one stage and go to `src/reading/`, where the proposal already puts
them. The change this asks of `REPO-STRUCTURE-PROPOSAL.md` is one sentence of principle
("level 1 names what the project ships") and one line in the tree.

**2. There is no name for cross-cutting code.** i18n, logger, metrics, identity, rbac and
privacy belong to no single concern — about 4,600 lines upstream. The trees above invent
`src/platform/` for them, which means the target root has **six** level-1 entries under `src/`,
not four. Either the proposal names a fifth concern, or these distribute into the concerns that
use them and some get duplicated.

**3. `reading/` overflows the four-or-five rule.** By rung 10 it held seven level-2 entries —
`static`, `ui`, `themes`, `state`, `data`, `reader`, `catalogue` — and `ui/` nests a third
level. The proposal's own constraint is "four or five entries at any level". The 2026-12
restructure eases this one: `state` and `data` are absorbed into rungs 5–6 (the lifted mono
components bring their loader with them), leaving `static`, `ui`, `themes`, `reader`,
`catalogue` — five, exactly at the limit — though `ui/`'s third level remains, and reading is
still simply the largest concern.

None of these is fatal, and finding them is arguably the ladder's first useful output: the
proposal reads well as a diagram, and these are the three places it stops being obvious once
something has to live in it. The first is already a proposed edit to
`REPO-STRUCTURE-PROPOSAL.md`; 2 and 3 have no answer that clean yet.

## Open questions — where a second opinion would help

1. **Rung 7 is overloaded — more so after the restructure.** The old rung 6's platform
   (`i18n`/`logger`/`metrics`) now lands here too, on top of a server, a database, an auth
   system, an authorisation model and migrations, and it is where a laptop stops being enough.
   Split it into *7a platform/identity* and *7b persistence* and accept eleven rungs? Better an
   extra rung than one nobody finishes.

2. **Is rung 9 in the wrong place?** A contributor who has climbed to rung 8 can already change
   the reader; they do not need mutation testing to do it. Putting meta-assurance before
   shipping assumes the audience wants to become a maintainer rather than a contributor. Should
   9 and 10 swap, or should 9 be optional — a branch off the ladder rather than a rung on it?

3. **Is "the browser" at rung 4 too late or too early?** Most real contributions are to the
   reader UI. Arriving at rung 4 of 10 means half the climb happens before a contributor
   touches the thing they most want to change. The alternative — browser at rung 2 —
   sacrifices the format-first story, which is the single most important idea in the
   architecture.

   *Partly answered by building it.* Rung 4's three findings — a non-unique `route`, two
   readers reaching different page sets, and a placeholder host filled two different ways —
   are all statements about the *format*, and none of them is sayable before rungs 2 and 3
   exist. A browser at rung 2 would have found the same three bugs and had no vocabulary to
   describe them. The ordering is right; what is still open is whether four rungs is too long
   to wait, which is a question about the audience rather than about the architecture.

   *Restructured around it (2026-12).* The browser is no longer one rung but three: rung 4
   brings Skeleton, the essential navigator and the course home page (cards deliberately dead
   ends); rung 5 adds the full typed-route range and the mono component framework; rung 6 adds
   theming, settings, the course tree and the calendar, ending with a course fully rendered
   (dynamic kinds excluded). The wait for *navigation* grows by one rung; the wait for
   *something that looks like the real reader* shrinks to rung 4's first hour. Whether that
   trade serves the audience is the live version of this question.

4. **Are rungs 2 and 3 doing enough to be rungs?** They are the smallest steps, and both are
   arguably infrastructure rather than capability. A reader might reasonably feel they have
   climbed two rungs and still cannot show anyone anything new.
