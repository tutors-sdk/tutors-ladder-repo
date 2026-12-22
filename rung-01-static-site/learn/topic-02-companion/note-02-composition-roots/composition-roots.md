---
icon:
  type: mdi:source-branch
  color: secondary
---

# Composition roots and dependency direction

Two ideas keep a program's parts from knotting together. Dependency direction says which part may
know about which. A composition root says where the parts are finally joined.

## Dependency direction

When module A imports module B, A depends on B: a change to B can break A, and A cannot be built
or tested without B. A program stays easy to change when those arrows all point one way, from the
parts that change often towards the parts that are stable and general.

On this rung the arrows are:

```
course/generator/authoring ──→ course/model
course/generator/site      ──→ course/model
apps/cli                   ──→ course/generator, course/model
```

The model sits at the bottom and imports nothing of ours. It is the vocabulary everything else
shares. The two halves of the generator depend on the model and not on each other. The CLI is at
the top.

Robert C. Martin calls the general form of this the Stable Dependencies Principle: depend in the
direction of stability. The Acyclic Dependencies Principle adds that the graph must have no
cycles, because a cycle makes every module in it depend on every other, and the layers stop
meaning anything.

## Rules that fail the build

A direction drawn on a diagram drifts. A direction written as a rule does not. This rung writes
its arrows in `.dependency-cruiser.cjs`:

- `course-model-imports-nothing`: the model may not import the generator or the CLI.
- `generator-site-knows-no-authoring`: rendering may not import the folder parser.
- `only-cli-composes`: nothing outside `src/apps/cli/` may import the CLI.
- `no-circular`: no import cycles anywhere.

`pnpm check:layers` runs them, and `pnpm check` runs that. Import something from `authoring/`
into `site/` and the check fails with the rule's name.

## The composition root

If the parts may not import each other, something must still call them in the right order. A
composition root is the one place that does. Mark Seemann's definition is a single location,
close to the program's entry point, where the object graph is put together. Everything else
receives what it needs and does not go looking for it.

Here the root is `buildWebsite` in `src/apps/cli/tutors.ts`. It is the only code that knows the
steps: find `course.md`, load KaTeX, parse, render, and copy assets only if rendering succeeded.
It also makes choices that belong to the program rather than to a library, such as always
turning maths on.

`buildWebsite` takes its steps as a second argument, a `Generator` with three functions, and
defaults to the real ones. That small seam is what lets `tests/bdd/website.test.ts` hand it a
generator whose rendering fails and check that no assets are copied, without mocking any module.
Passing collaborators in, rather than reaching for them, is dependency injection in its plainest
form: no framework, just a parameter.

## Read further

- Robert C. Martin, *Clean Architecture* (2017): the dependency rule and the component principles.
- Mark Seemann and Steven van Deursen, *Dependency Injection: Principles, Practices, and Patterns*
  (2019): the composition root.
- The dependency-cruiser documentation, for the rule format this rung uses.
