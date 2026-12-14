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

## Why ten rungs, and how they are paced

Measured against the real repository:

| | lines |
|---|---|
| product — 39 packages, 5 apps | ~31,800 |
| `tests/` | 50,028 |
| `scripts/` | 14,045 |
| **rung 1 as built** | **~3,300** |

That is a 29× span over nine steps — about 1.45× per rung, which is gentle enough that **line
count is not the constraint. New concepts are.** Each rung is budgeted at roughly four to six
genuinely new ideas.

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
src/
  format/      what a course IS           1,528 lines   imports nothing
  authoring/   markdown folder → Course     843 lines
  reading/     Course → website             529 lines
  tutors.ts    the composition root
  main.ts      the command
```

`authoring/` has never heard of HTML. `reading/` cannot read a `.md` file. Enforced by
dependency-cruiser, not by convention — and it found a real import cycle in the SDK model the
first time it ran.

Sixteen of the nineteen learning-object types render. `quiz`, `notebook` and `whiteboard` are
deliberately absent and stay in the vocabulary, so the rung is a true subset of the real model
rather than a fork of it. Two purpose-built fixture courses, after `tutors-starter` and
`layout-reference-course`.

Six requirements written in the house EARS style, as the titles of the tests that prove them.

**Leaves open:** the Course never leaves the process.

---

## Rung 2 — The format is the product

```
tutors build      → tutors.json          the Course leaves the process
tutors validate   → findings on stderr   the course is checked, not rendered
```

- **`tutors.json`** — the serialisation boundary. `format/` acquires a public shape.
- **A JSON Schema generated from the TypeScript types**, committed, with a gate that fails when
  it goes stale. First encounter with generated code you check in, and why that needs a drift
  check.
- **`tutors validate`** — schema conformance plus six or eight real course rules with their
  real `V0xx` codes.
- **Contract tests** — a corpus of course folders with expected `tutors.json`. The generator
  cannot change its output by accident.

*Still one Node program, no framework — a small step that establishes the idea everything above
depends on: the format is the product, and the static site is merely its first consumer. The
reader cannot exist before `tutors.json` does.*

**Leaves open:** the validator imports the whole generator just to reach the model.

## Rung 3 — A workspace, and the boundaries that earn it

Split into `@tutors/model`, `gen`, `course-rules`, `cli`. Mostly code *moved*, which makes room
for the gates: one entry point per package (deep imports fail), the api-surface report, knip
for dead code.

The lesson worth carrying: dependency-cruiser keeps enforcing layers **by path, not by
package** — exactly what the real repo does with 39 packages. Packaging and architecture are
different decisions.

This is also where **`vitest-cucumber` and `.feature` files land**, binding each Rule to the
test that proves it. (The EARS *audit* — the linter with its closed system list and permanent
id registry — waits for rung 9.)

## Rung 4 — The browser

The single biggest conceptual cliff, so it carries nothing else. A SvelteKit app on the static
adapter that fetches `tutors.json` and renders the course the static generator already renders.
No server, no account, no store.

Components in one flat folder, almost no styling — ugly on purpose, so rung 5 has a reason to
exist.

*New: a framework, a build step, client rendering, file-based routing, component tests, the
first e2e.*

## Rung 5 — A component system

`ui-primitives → ui-navigators → ui-components` (982 / 1,944 / 2,983 lines upstream), enforced
the way `format/authoring/reading` already is. Themes. Accessibility as a gate rather than a
hope.

## Rung 6 — State that outlives a page

`runes`, the course store, `data-api`, `i18n` (2,903 lines upstream — larger than the entire
rung-1 generator), logger and metrics. The reader's real mental model appears.

**Leaves open:** everything is still anonymous and local. Nothing is remembered.

## Rung 7 — An account, a server, a database

Supabase, better-auth, `rbac`, `privacy`. The first migration, the first RLS policy, the first
secret. The app stops being static.

**This is the second cliff and the one place the ten-rung budget strains** — see the open
questions.

## Rung 8 — Live, and the three objects that needed all of it

Presence, the live dashboard, `community`, `connect` — and `quiz`, `notebook` and `whiteboard`,
the three types rung 1 named as missing. Seven rungs of payoff, and the point where the reader
stops being a document viewer.

## Rung 9 — Assurance about the assurance

Not "tests arrive" — tests arrive on every rung. This is the meta layer: mutation testing with
floors, fuzz, coverage floors, conformance and validate-corpus, performance and Lighthouse
budgets, suite-health, architecture tests, the ratchet pattern, the EARS audit.

Enormous in line count, narrow in concepts — which is why it fits one rung.

## Rung 10 — Shipping it

Docker, compose, k8s (87 files across `deploy`, `services`, `observability`), SLOs and alerting,
the release harness, deploy pins, changelog generation, OpenVEX — plus the remaining apps:
catalogue, time, validator.

Now it is the repository.

---

## A through-line worth noting

The ladder is `docs/REPO-STRUCTURE-PROPOSAL.md` built in order. `format` and
`authoring`/`reading` exist from rung 1; `community` arrives at rung 8; `operate/` and `tools/`
at rung 10. That turns the proposal from a diagram into something a reader has actually
climbed.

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
