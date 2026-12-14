# Rung 1 — A course is a folder, and here is the program that reads it

You already write Tutors courses. You know that `topic-01-getting-started/` is a topic and that
a `talk-` folder wants a PDF beside its markdown. This rung is the program that turns that
knowledge into a website — about 2,900 lines of TypeScript, all of it real.

```
npx tutors website
```

One command. No server, no account, no database, no build step.

## Start here: run it on your own course

```bash
pnpm install
cd ~/my-course           # a course you have actually taught
node /path/to/rung-1/src/main.ts website
open html/index.html
```

Then compare `html/` against the site you publish. It is the same generator.

### Or build the demo course

If you would rather look at something first, there are two courses in `tests/fixtures/`, each
shaped like courses you have seen:

| | |
|---|---|
| **`minimal-course/`** | an ordinary small course, after `tutors-starter`: two topics, units, a lecture, a lab, a note, a link. The unit tests assert against it, so it is the one to step through in a debugger. |
| **`demo-course/`** | after `layout-reference-course`, and its subject is *layout* — a unit at the course root, a side unit holding topics, a topic nested three composites deep. Build this one to see what the tree is actually allowed to look like. |

```bash
cd tests/fixtures/demo-course && node ../../../src/main.ts website && open html/index.html
```

There are VS Code launch configurations for both, in `.vscode/launch.json` at the repository
root.

## What this rung is

```
src/
  format/      what a course IS            1,528 lines   imports nothing
  authoring/   a folder of markdown → a Course    843 lines
  reading/     a Course → a website               529 lines
  tutors.ts    the composition root                 ~60 lines
  main.ts      the command                          ~35 lines
```

Three folders and two files. The arrows point one way and are checked, not just drawn:

```
authoring ──┐
            ├──→ format
reading   ──┘

tutors.ts ──→ authoring, reading
```

`authoring/` has never heard of HTML. `reading/` cannot read a `.md` file. They meet in
`tutors.ts` and nowhere else — which is why you can read either half without holding the other
in your head, and why a second reader could be added later without touching the authoring side.

Run `pnpm check:layers` and dependency-cruiser will tell you if that stops being true.

> **Worth noticing:** there are no workspace packages here — one `package.json`, not one per
> folder. (`pnpm-workspace.yaml` exists only because pnpm now keeps its settings there.) The
> architecture lives in `.dependency-cruiser.cjs`, as rules, not in `package.json` files. The
> real Tutors monorepo works the same way: it has 39 packages and it enforces its layers **by
> path**, not by package boundary. Packaging and architecture are different decisions, and
> this rung keeps them apart.

## A reading order

2,900 lines is too much to read front to back. Read these, in this order, and you will have the
shape of it. About 700 lines.

**1. How does Tutors know `topic-01-getting-started` is a topic?**
`src/authoring/gen/resource-builder.ts` and `file-utils.ts` (~380 lines)

There is no registry and no config. A folder's kind is the first part of its own name, and a
folder with no kind inherits the kind of its nearest typed ancestor — which is why `img/`
inside a `talk-` folder belongs to that talk. See `findLastMatchingString`, and the tests in
`tests/unit/folder-typing.test.ts`.

**2. How does my frontmatter become properties?**
`src/authoring/gen/course-builder.ts` (~250 lines)

One small `build…` function per learning-object kind. `buildTalk` looks for a PDF, `buildLab`
walks the numbered steps, `buildWeb` reads the `weburl` file. This is the file you would touch
to add a new kind.

**3. How does my lab become that page?**
`src/reading/static/templates/*.vto` and `course-emitter.ts`

Vento templates, one per kind. `Lab.vto` is the page you have been reading in your browser for
years.

**4. The format itself** — `src/format/` — is reference, not reading. Open it when one of the
first three raises a question.

## Exercises

In rough order of what they teach.

1. **Change an icon or a colour.** `src/reading/static/styles.ts`. Rebuild. Thirty seconds, and
   it proves the loop works.
2. **Surface a new frontmatter field.** Add one in `course-builder.ts`, show it in a `.vto`.
   You have now touched both halves.
3. **Add a learning-object type.** The big one. You will edit `format/` (the vocabulary),
   `authoring/` (a `build…` function) and `reading/` (a template) — the whole pipeline in one
   small diff. This is what a contributor's first real pull request to Tutors looks like.
4. **Break the architecture on purpose.** Import something from `reading/` into `authoring/`.
   Run `pnpm check:layers`. Read what it says.

## Quality, from the first rung

Two-thirds of the real Tutors repository is assurance machinery. It is not bolted on at the
end, and it is not bolted on here either.

```bash
pnpm check        # types, architecture, tests
```

- **`pnpm check:types`** — `tsc --noEmit`, with `erasableSyntaxOnly` so the source runs on Node
  with no build step at all.
- **`pnpm check:layers`** — dependency-cruiser. The architecture above, as rules. It refuses
  cycles too, and it found a real one in this code the first time it ran.
- **`pnpm test`** — Vitest. `tests/unit/` for the parts, `tests/bdd/` for the requirements.

### Requirements you can read

`tests/bdd/website.feature` is worth reading on its own. It holds six requirements, written
the way the real Tutors repository writes its 466 of them:

```gherkin
@rule-0001 @ears-event-driven
Rule: When static generation fails, tutors shall write a diagnostic to stderr, exit
      non-zero and leave the course assets uncopied.
```

Four things are load-bearing in that, and all four are conventions worth carrying up the
ladder:

| | |
|---|---|
| **The `Rule:` title *is* the requirement** | not a heading above one. It holds exactly one "shall". |
| **The word before "shall" is a system** | `tutors` here. The real repo has a closed list of six and rejects anything else. |
| **The tag declares the EARS pattern** | `When …` is event-driven. There are five patterns; these six Rules happen to all be one of them. |
| **The id is permanent** | a Rule keeps `@rule-0001` when its wording changes, and a deleted id is never reused. |

The scenarios under each Rule are the proof, and `tests/bdd/website.test.ts` carries them, one
`describe` per Rule titled with that exact sentence. Read the two files side by side.

Rule 0001 is the most interesting one on this rung, and it is not about building a site. A
half-written `html/` folder that looks finished is worse than no folder at all — an author
would publish it. The rule is six lines in `src/tutors.ts`, and it is the kind of judgement
that separates a script from a program.

**Rule 0004 is here because the first version of this rung broke it:**

> *When a learning object provides an image file or an icon, tutors shall name that picture in
> every image element it writes for the learning object.*

A card with `src="./topic-01-content/"` renders as a broken image in every browser, and the
build still exits zero. Nothing else in the pipeline notices. Delete any `.png` from
`tests/fixtures/demo-course/` and watch that test name the exact path it broke.

> **What rung 1 cannot do yet.** Nothing binds the feature file to the tests. The real
> repository loads `.feature` files with `vitest-cucumber`, so a Rule no test proves — or a
> test that proves no Rule — fails the build, and a linter (`pnpm test:ears:audit`) checks
> every Rule's shape against the conventions above. Here the correspondence is kept by eye.
> It is the one part of the assurance system this rung states without enforcing.

## What is not here, and why

| Missing | Because |
|---|---|
| `quiz`, `notebook`, `whiteboard` | each needs something to run: a marker, a kernel, somewhere to keep the drawing |
| `tutors.json` | nothing else reads the format yet, so it never leaves the process |
| the reader, the catalogue, live, time | no apps on this rung |
| a database, a server, an account | rungs 1 onward need none; you can climb a long way on a laptop |
| `tutors build`, `validate`, `import`, `rewire`, `create` | five of the real program's six commands. Each needs something this rung does not have |

The three missing learning-object types are the most useful absence. You use them. Finding they
are not here tells you exactly what they cost.

> The vocabulary in `src/format/` still *lists* all nineteen kinds, including the three that
> cannot render. That is deliberate: this rung is a true subset of the real model, not a fork
> of it.
