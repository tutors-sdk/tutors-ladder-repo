# The Tutors ladder

A way into the Tutors SDK for people who already publish Tutors courses.

You know the format from the outside: `course.md`, `topic-01-…/`, a PDF beside a `talk-`
folder, `properties.yaml`. This repository is the inside, introduced one rung at a time. Each
rung is a complete, working Tutors monorepo in its own right — you can clone it, install it,
run it, and read all of it. Each rung adds one idea, and the directory it earns.

The climb ends where the real repository begins: able to open a pull request against
[tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo).

## The rungs

| | Rung | Theme | Status |
|---|---|---|---|
| 1 | [`rung-1/`](./rung-1) | **Your folder, read by a program.** `npx tutors website` — a complete static course, built from files alone | drafted |
| 2 | [`rung-2/`](./rung-2) | **The format is the product.** `tutors build` writes `tutors.json`, `tutors validate` checks the folder it came from | drafted |
| 3 | [`rung-3/`](./rung-3) | **A workspace, and the boundaries that earn it.** Six packages, one door each, and the gates that keep the graph honest | drafted |
| 4 | [`rung-4/`](./rung-4) | **Skeleton, a shell, and the course home page.** The browser arrives in three steps (rungs 4–6); this one wires Tailwind + Skeleton as the mono-repo does and renders `/` — its cards deliberately go nowhere yet | drafted |

Later rungs are not committed to yet. [`docs/the-ladder.md`](./docs/the-ladder.md) proposes all
ten, with the reasoning for the order and the open questions it has not settled. In outline:
the JSON contract; a workspace; then the browser in three steps — Skeleton and the home page,
typed routes and the component framework, theming/settings/tree/calendar until a course renders
completely (rung 6); platform, a server and a database; live, with the dynamic learning objects;
the assurance system; shipping.

## How a rung is built

Every rung holds itself to the same three gates, from the first one:

```bash
pnpm check      # types, architecture, tests
```

Nothing in a rung is a teaching mock. The code is the real Tutors code with the parts a later
rung introduces removed — so what you read here is what you will meet in the monorepo.

## Structure

Each rung follows the layout proposed for the monorepo itself: level 1 names the concerns of
the project, level 2 names the architecture within each concern.

```
rung-N/
  src/
    format/      the contract — what a course is
    authoring/   a folder of markdown → a Course
    reading/     a Course → a course site
    …            further concerns as later rungs earn them
  tests/
  docs/
```

A directory appears on the rung that earns it, and the converse is the rule that keeps the tree
honest: **a directory no rung earns probably should not exist.** By rung 1 there are three
concerns under `src/` and no `operate/`, no `tools/`, no workspace — because nothing yet needs
them.
