---
icon:
  type: mdi:help-circle-outline
  color: 8A570D
---

# Why a second reader

Rungs 2 and 3 made a claim they could not test: the format is the product, and the static site is
only its first consumer. Rung 2 turned `tutors.json` into a contract with a schema and a golden
file. Rung 3 split the code into workspace packages so that `@tutors/types` can be installed on its
own. But with one consumer, "the format is the product" is a statement about a program nobody has
written. Rung 4 writes it.

## What the rung below left open

Rung 3 ended with a contract, a validator and clean package boundaries, and one program reading the
format: the static generator, which is the same code that wrote it. A format read only by its
author has never been read by anyone who did not already know what it meant. Gaps hide in what the
writer and the reader both assume.

The reader on this rung shares `@tutors/model` and `@tutors/types` with the generator, and nothing
else: no template, no route, no line of layout. It reads a published `tutors.json` over HTTP even
in development. That is the whole test of the claim.

## What the second reader found

Building it found three disagreements, which `docs/the-browser.md` tells in full.

1. **`lo.route` is not unique.** A unit takes its parent topic's route, so the minimal fixture
   course has 12 pages and only 10 distinct routes, and the demo course 25 pages and 19. The static
   generator writes a folder per learning object and never asks the inverse question; a browser has
   to, on every navigation. `tests/unit/route-measurement.test.ts` records those numbers so the day
   they become equal somebody notices.
2. **The two readers reach different sets of pages.** The static site draws units inline; the
   mono-repo's reader gives them pages of their own. This rung draws one page, so the question waits
   for rung 5, which answers it with an asymmetric requirement rather than forcing the two equal.
3. **The format writes URLs with a hole in them.** Pictures are written as
   `https://{{COURSEURL}}/topic-01/topic.png`, because the author cannot know where the course will
   be published. The generator rewrites them to relative paths; the reader fills the hole with the
   host it fetched the course from. A gap remains: the scheme is always `https://`, so over plain
   http the pictures fail and fall back to icons. Rung 5 fixes it.

## Why it matters beyond Tutors

Any data format with one producer and one consumer, written by the same people, is untested in the
way that counts. A second, independent consumer is cheap compared with what it finds. The useful
result is often not a forced equality but a measured gap and a requirement that says which side
must give way.

The rung also shows the price of a browser: code that runs there cannot touch `node:fs`. The rule
that keeps the generator out of the reader is only enforceable because `course/types` and
`course/model` were kept free of Node imports from rung 1. A boundary drawn early is paid for here.

## What this rung leaves open

The cards lead nowhere, the course is named by a `?course=` query string that any link would lose,
and the only state is the course service's cache. Rung 5 makes every card a link and the course part
of every URL.
