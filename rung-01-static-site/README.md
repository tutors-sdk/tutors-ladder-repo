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
node /path/to/rung-01-static-site/src/apps/cli/main.ts website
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
cd tests/fixtures/demo-course && node ../../../src/apps/cli/main.ts website && open html/index.html
```

There are VS Code launch configurations for both, in `.vscode/launch.json` at the repository
root.

## What this rung is

```
src/
  apps/cli/       command entry point and composition root
  course/model/   the in-memory Course model         1,528 lines   imports nothing
  course/generator/
    authoring/    a folder of markdown → a Course     843 lines
    site/         a Course → a website                529 lines
```

Three folders and two files. The arrows point one way and are checked, not just drawn:

```
course/generator/authoring ──→ course/model
course/generator/site      ──→ course/model
apps/cli                   ──→ course/generator, course/model
```

The generator keeps parsing and site rendering as separate internal modules. The CLI composes
them; the course model stays independent of both.

Run `pnpm check:layers` and dependency-cruiser will tell you if that stops being true.

The architecture, with its diagrams and the decisions behind it, is in [docs/architecture.md](docs/architecture.md).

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
`src/course/generator/authoring/resource-builder.ts` and `file-utils.ts` (~380 lines)

There is no registry and no config. A folder's kind is the first part of its own name, and a
folder with no kind inherits the kind of its nearest typed ancestor — which is why `img/`
inside a `talk-` folder belongs to that talk. See `findLastMatchingString`, and the tests in
`tests/unit/folder-typing.test.ts`.

**2. How does my frontmatter become properties?**
`src/course/generator/authoring/course-builder.ts` (~250 lines)

One small `build…` function per learning-object kind. `buildTalk` looks for a PDF, `buildLab`
walks the numbered steps, `buildWeb` reads the `weburl` file. This is the file you would touch
to add a new kind.

**3. How does my lab become that page?**
`src/course/generator/site/templates/*.vto` and `course-emitter.ts`

Vento templates, one per kind. `Lab.vto` is the page you have been reading in your browser for
years.

**4. The format itself** — `src/course/` — is reference, not reading. Open it when one of the
first three raises a question.

## Exercises

In rough order of what they teach.

1. **Change an icon or a colour.** `src/course/generator/site/styles.ts`. Rebuild. Thirty seconds, and
   it proves the loop works.
2. **Surface a new frontmatter field.** Add one in `course-builder.ts`, show it in a `.vto`.
   You have now touched both halves.
3. **Add a learning-object type.** The big one. You will edit `course/model/` (the vocabulary),
   `course/generator/authoring/` (a `build…` function) and `course/generator/site/` (a template) — the whole pipeline in one
   small diff. This is what a contributor's first real pull request to Tutors looks like.
4. **Break the architecture on purpose.** Import something from `course/generator/authoring/` into `course/generator/site/`
   (rendering takes a `Course`, never the author's files). Run `pnpm check:layers` and read what
   `generator-site-knows-no-authoring` says. The other direction is allowed, so importing from `site/`
   into `authoring/` passes.

## Learn

`learn/` is a small Tutors course about this rung: what it is, why it exists, a tour of the
code, and the ideas behind it. `pnpm learn` builds it with this rung's own `tutors website`
into `learn/html/`, which git ignores; open `learn/html/index.html`. `tests/unit/learn.test.ts`
holds that it keeps building.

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
- **`pnpm test`** — Vitest. `tests/unit/` for the parts, `tests/bdd/` for the requirements the
  whole program owes its author.

### Requirements you can read

`tests/bdd/website.test.ts` holds six requirements, written the way the real Tutors repository
writes its 466 of them. Each is the title of a `describe`:

```ts
describe("0001: When static generation fails, tutors shall write a diagnostic to stderr,
          exit non-zero and leave the course assets uncopied.", () => {
```

That is not a test name with an unusual amount of prose in it. Four things are load-bearing,
and all four are conventions worth carrying up the ladder:

| | |
|---|---|
| **The title *is* the requirement** | not a label for one. It holds exactly one "shall". |
| **The word before "shall" is a system** | `tutors` here. The real repo has a closed list of six and rejects anything else. |
| **The condition comes first** | `When …` — this is EARS, which has five such patterns. All six here happen to be event-driven. |
| **The number is a permanent id** | a requirement keeps `0001` when its wording changes, and a deleted id is never reused. |

The `it`s inside are the proof. Run `pnpm test:bdd` and the output reads as the requirements
with their evidence indented underneath.

Requirement 0001 is the most interesting one on this rung, and it is not about building a
site. A half-written `html/` folder that looks finished is worse than no folder at all — an
author would publish it. It is six lines in `src/apps/cli/tutors.ts`, and it is the kind of judgement
that separates a script from a program.

**0004 is here because the first version of this rung broke it:**

> *When a learning object provides an image file or an icon, tutors shall name that picture in
> every image element it writes for the learning object.*

A card with `src="./topic-01-content/"` renders as a broken image in every browser, and the
build still exits zero. Nothing else in the pipeline notices. Delete any `.png` from
`tests/fixtures/demo-course/` and watch that test name the exact path it broke.

> **Why there is no `.feature` file here.** The real repository keeps these sentences in
> Gherkin, in `tests/bdd/*.feature`, and binds them to their tests with `vitest-cucumber`: a
> requirement nothing proves, or a test proving no requirement, fails the build. On top of
> that `pnpm test:ears:audit` lints every sentence — one "shall", a known system name, a
> recognised pattern, an id that has never been reused — across all 466 of them.
>
> Neither is on this rung. A separate document that nothing checks against the tests would
> drift the week it was written, so the requirement lives in the one place that has to stay
> true. The `.feature` file is worth having, and it arrives on the rung that earns the runner
> to enforce it.

## Release it

A rung is something you can release, not only something you can run. It has one version, in
`package.json`; a `CHANGELOG.md` that says what each version holds; and two scripts:

```bash
pnpm release:check   # pnpm check, then: is the version, changelog, licence and privacy in order?
pnpm release:pack    # the demo site as a reproducible zip, the release notes and SHA256SUMS
node src/apps/cli/main.ts --version
```

A release is a tag `rung-01-vX.Y.Z`, a GitHub release carrying what `release:pack` wrote, and a
green build, made by a workflow after a hand-written release pull request. What the version
promises, and how the release is made, is in [docs/the-release.md](docs/the-release.md).

**Exercise.** Prepare release 1.1.0 on a branch: add a line under `## [Unreleased]` in
`CHANGELOG.md`, move it into a new `## [1.1.0]` section, and run `pnpm release:check` *before*
you touch `package.json`. Read the line it prints, fix it, and run `pnpm release:pack` twice.
Compare the two `SHA256SUMS`, then ask yourself which line of the semver table your change
belongs to, and whether 1.1.0 was the right number.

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

> The vocabulary in `src/course/` still *lists* all nineteen kinds, including the three that
> cannot render. That is deliberate: this rung is a true subset of the real model, not a fork
> of it.
