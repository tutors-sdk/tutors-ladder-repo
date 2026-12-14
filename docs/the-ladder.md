# The Tutors Ladder — a proposal for review

> **Status.** Rung 1 is built and green. Rungs 2–10 are a proposal, open for comment. The
> open questions at the end are the ones where a second opinion changes what gets built.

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
| **4** | The browser | `reading/reader` · `tests/{component,e2e}` | a framework · a build step · client rendering · file-based routing · component and e2e testing | 7k |
| **5** | A component system | `reading/ui/{primitives,navigators,components}` · `reading/themes` · `tests/a11y` | layered component libraries · design tokens · theming · a11y as a gate | 10k |
| **6** | State that outlives a page | `reading/{state,data}` · `platform/{i18n,logger,metrics}` | reactive state outside components · a client data layer · caching · localisation · structured logging | 13k |
| **7** | An account, a server, a database | `platform/{identity,rbac,privacy}` · `operate/supabase` · `tests/security` | authn vs authz · row-level security · migrations as code · secrets · the server/client split | 17k |
| **8** | Live, and the three objects that needed all of it | `src/community/` — the fourth concern | channels and presence · optimistic UI · ordering and conflict · the second app | 22k |
| **9** | Assurance about the assurance | eight more `tests/` tiers · `tests/checks` | ratchets and floors · mutation score · fuzz testing · test tiering · meta-tests | ~45k |
| **10** | Shipping it | `operate/{deploy,services,observability,release}` · the last three apps | containers · orchestration · SLOs · release engineering · supply-chain attestation | ~96k |

Sizes are indicative lines of TypeScript and Svelte, cumulative. Measured against the real
repository: ~31,800 lines of product across 39 packages and 5 apps, 50,028 in `tests/`, 14,045
in `scripts/`. That is a 29× span over nine steps — about 1.45× per rung, gentle enough that
**line count is not the constraint. New concepts are.** Each rung is budgeted at four to six
genuinely new ideas; rungs 9 and 10 are enormous in lines and narrow in concepts, which is why
they fit.

A standing principle: **every rung brings its own assurance.** Rung 1 already ships
dependency-cruiser, type checking and requirement-level tests. Testing is not a rung; it is a
property of every rung.

---

## Rung 1 — A course is a folder, and here is the program that reads it

**Built and green.** Everything below this line is a proposal; this part exists.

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

## Rung 3 — A workspace, and the boundaries that earn it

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

## Rung 4 — The browser

```
rung-4/
├─ src/
│  ├─ format/{model,schema,rules}/
│  ├─ authoring/gen/
│  ├─ reading/
│  │  ├─ static/              the rung-1 generator — still here, still passing
│  │  └─ reader/           ←  SvelteKit, static adapter, fetches tutors.json
│  │     ├─ src/routes/
│  │     └─ src/lib/components/     forty components in one folder, on purpose
│  └─ cli/
├─ tests/
│  ├─ … as rung 3
│  ├─ component/           ←  happy-dom
│  └─ e2e/                 ←  playwright
└─ tools/ · reports/ · docs/
```

The single biggest conceptual cliff, so it carries nothing else: no server, no account, no
store. Two readers over one format — the payoff for rungs 2 and 3.

Components stay inside the app, flat and barely styled, so rung 5 has a reason to exist.

Note the app sits at `src/reading/reader/`, not `apps/reader/` — this is where the proposal's
most contentious claim gets tested for the first time.

## Rung 5 — A component system

```
│  ├─ reading/
│  │  ├─ static/
│  │  ├─ ui/
│  │  │  ├─ primitives/    ←  982 lines upstream
│  │  │  ├─ navigators/    ←  1,944
│  │  │  └─ components/    ←  2,983
│  │  ├─ themes/           ←  812
│  │  └─ reader/              now only routes
├─ tests/
│  └─ a11y/                ←  axe in component tests, keyboard paths in e2e
```

The three layers enforced the way `format/authoring/reading` already is. Accessibility as a
gate rather than a hope.

## Rung 6 — State that outlives a page

```
│  ├─ reading/
│  │  ├─ static/ · ui/ · themes/ · reader/
│  │  ├─ state/            ←  runes, the course store      1,800 upstream
│  │  └─ data/             ←  the client data layer
│  └─ platform/            ←  cross-cutting, and nameless in the proposal
│     ├─ i18n/                2,903 upstream — larger than the whole rung-1 generator
│     ├─ logger/              904
│     └─ metrics/             137
```

The reader's real mental model appears: the course tree held once, navigated, cached, derived
from.

**Leaves open:** everything is still anonymous and local. Nothing is remembered.

## Rung 7 — An account, a server, a database

```
│  └─ platform/
│     ├─ i18n/ · logger/ · metrics/
│     ├─ identity/         ←  better-auth, sessions, hooks.server.ts
│     ├─ rbac/             ←  402 upstream
│     └─ privacy/          ←  87
├─ operate/                ←  earned
│  └─ supabase/
│     └─ migrations/          ten of them upstream
├─ tests/
│  └─ security/            ←
└─ .env.example
```

The first migration, the first RLS policy, the first secret. The app stops being static.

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
│  ├─ reading/     static/ · ui/ · themes/ · state/ · data/ · reader/ · catalogue/   ←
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

**3. `reading/` overflows the four-or-five rule.** By rung 10 it holds seven level-2 entries —
`static`, `ui`, `themes`, `state`, `data`, `reader`, `catalogue` — and `ui/` nests a third
level. The proposal's own constraint is "four or five entries at any level". Reading is simply
the largest concern, so either the rule bends there or `reading/` splits.

None of these is fatal, and finding them is arguably the ladder's first useful output: the
proposal reads well as a diagram, and these are the three places it stops being obvious once
something has to live in it. The first is already a proposed edit to
`REPO-STRUCTURE-PROPOSAL.md`; 2 and 3 have no answer that clean yet.

## Open questions — where a second opinion would help

1. **Rung 7 is overloaded.** A server, a database, an auth system, an authorisation model and
   migrations in one step, and it is where a laptop stops being enough. Split it into *7a
   identity* and *7b persistence* and accept eleven rungs? Better an extra rung than one nobody
   finishes.

2. **Is rung 9 in the wrong place?** A contributor who has climbed to rung 8 can already change
   the reader; they do not need mutation testing to do it. Putting meta-assurance before
   shipping assumes the audience wants to become a maintainer rather than a contributor. Should
   9 and 10 swap, or should 9 be optional — a branch off the ladder rather than a rung on it?

3. **Is "the browser" at rung 4 too late or too early?** Most real contributions are to the
   reader UI. Arriving at rung 4 of 10 means half the climb happens before a contributor
   touches the thing they most want to change. The alternative — browser at rung 2 —
   sacrifices the format-first story, which is the single most important idea in the
   architecture.

4. **Are rungs 2 and 3 doing enough to be rungs?** They are the smallest steps, and both are
   arguably infrastructure rather than capability. A reader might reasonably feel they have
   climbed two rungs and still cannot show anyone anything new.
