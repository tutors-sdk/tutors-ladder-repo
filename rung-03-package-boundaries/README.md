# Rung 3 — A workspace, and the boundaries that earn it

Almost no code was written for this rung. Five `package.json` files were, and between them they
found three things about the architecture that were wrong.

That is the argument, and it is not tidiness:

> **A folder boundary is a suggestion. A package boundary has a dependency list, and a
> dependency list can be wrong out loud.**

```
@tutors/types     src/course/types      the vocabulary + tutors.json's shape — imports nothing
  ↑        ↑
model    rules    src/course/…          rules does not depend on the model at all
  ↑    ↑
@tutors/gen       src/course/generator  parses courses and emits JSON or a static site
  ↑
@tutors/cli       src/apps/cli         the composition root
```

## Start here

```bash
pnpm install
pnpm check                 # types · layers · dead code · 140 tests
cat reports/api-surface.md # everything the five packages offer each other
```

Then try to break a boundary, which is faster than reading about one:

```bash
# reach past an entry point
node -e 'import("@tutors/rules/tree.ts")'
#   ERR_PACKAGE_PATH_NOT_EXPORTED

# import a package you did not declare — add this to src/course/rules/report.ts
echo 'import { generateStaticSite } from "@tutors/gen";' >> src/course/rules/report.ts
pnpm check:layers
#   error rules-knows-no-generator: src/course/rules/report.ts → src/course/generator/index.ts
```

## What the split found

**1. The contract was dragging a markdown renderer behind it.** On rung 2, `course/types/`
read the kind list out of `course/model/` — one harmless-looking import. As packages it means
anything wanting to know *the shape of tutors.json* installs markdown-it, KaTeX and Shiki to
find out. The vocabulary moved to the bottom of the graph as `@tutors/types`, which depends on
nothing.

**2. The validator never needed the model.** Once the vocabulary moved, `@tutors/rules` turned
out to need only `@tutors/types`. Rung 2's design claim — *the validator reads the folder, not
the course* — went from a comment to three lines of `package.json` that cannot say otherwise.

**3. The model was re-exporting its own dependency.** The first run of `tools/api-surface.ts`
reported 85 exports from `@tutors/model`, most of them the whole of `@tutors/types` passing
through a stray `export *`. A package that re-exports its dependency makes that dependency's
surface its own, and undoes the boundary it just drew. Removing it took the model to 65 and
made three consumers say which package they actually wanted.

`docs/the-workspace.md` has the long version, including how Node runs TypeScript across
workspace links with no build step.

The architecture, with its diagrams and the decisions behind it, is in [docs/architecture.md](docs/architecture.md).

## What changed since rung 2

```
src/
  course/
    types/        ← @tutors/types   vocabulary + contract             imports nothing
    model/          @tutors/model   the Course in memory
    rules/          @tutors/rules   V001 to V012                       depends on types
    generator/      @tutors/gen     parser + tutors.json + static site
  apps/cli/       ← @tutors/cli     tutors.ts + main.ts became a package
tools/
  api-surface.ts ←  what each package offers, as a committed file
reports/
  api-surface.md ←  that file
tests/
  bdd/
    features/  ←  three .feature files, thirteen Rules
    steps/     ←  the bindings
  architecture/ ← the boundaries, checked
  unit/ contract/ fixtures/ support/
knip.json      ←  dead files and unused dependencies
docs/
  the-format.md  the-contract.md  the-workspace.md ←
```

## The Gherkin arrives

Rung 1 wrote six requirements as `describe` titles and said the `.feature` file would come
*"on the rung that earns the runner"*. This is that rung.

```gherkin
  @rule-0004 @ears-event-driven
  Rule: When a learning object provides an image file or an icon, tutors shall name that
        picture in every image element it writes for the learning object.

    Scenario: a lab takes its card picture from its img folder
      Given the demo fixture course
      When the author runs tutors website
      Then the site shall refer to "book-a/img/main.png"
```

```ts
Rule("When a learning object provides an image file or an icon, tutors shall name …", ({ RuleScenario }) => {
  RuleScenario("a lab takes its card picture from its img folder", ({ Given, When, Then }) => { … });
});
```

`@amiceli/vitest-cucumber` binds them, and the binding is strict **both ways**: a Rule no
`Rule(...)` claims fails the suite, and a `RuleScenario` naming no scenario fails with
`FeatureUknowScenarioError`. Nothing is kept in step by eye any more. Worth proving rather
than believing — add a Rule to a feature file and run `pnpm test:bdd`.

Thirteen Rules across three features, and all thirteen pass the real repository's
`pnpm test:ears:audit` unchanged: one "shall" each, a system name from the closed list, and an
`@ears-*` tag that matches the sentence. That linter itself arrives at rung 9, with the rest
of the machinery that checks the machinery.

**A detail that teaches something.** A step expression is declared once per scenario, so five
assertions of the same shape become a table rather than five `And`s:

```gherkin
      Then a page shall exist at each of these routes:
        | route                              | arrangement                        |
        | unit-1                             | a unit at the course root          |
        | side-unit                          | a side unit at the course root     |
        | unit-2/topic-05/unit-1/topic-05-1  | a topic three composites deep      |
```

The second column is never read by any code. It is there because the table is the evidence,
and evidence a reviewer can read is the point of writing requirements down at all.

## Quality: a third artefact, and a third gate

```bash
pnpm check   # types · layers · dead code · tests
```

**`reports/api-surface.md`** — every name each package offers the others, generated by
`tools/api-surface.ts` from TypeScript's own compiler. A `package.json` says what a package
*depends on*; nothing says what it *offers*, so the offer changes by accident: someone adds
`export` to use a helper in a test, and a private detail is now something others can build on.
Widening a surface is a decision, and this puts it in a diff where somebody can ask about it.

> Generate · commit · gate — for the third time on this ladder, after the JSON schema and the
> golden file. By now it should read as the answer to "how do I stop this drifting?" rather
> than as a trick.

**`knip`** — a file nothing imports, a dependency nothing uses. Note what it is configured
*not* to check: unused exports. A rung of the ladder is a true subset of the real model, so
`@tutors/model` legitimately exports more than this rung consumes. A gate that is wrong about
your project teaches people to ignore gates.

**`tests/architecture/packages.test.ts`** — four checks, of which two are a pair worth having:
every `@tutors/…` a package imports is in its `dependencies`, and every `@tutors/…` in its
`dependencies` is imported. Between them, `package.json` stops being a wish and becomes a
description — which is the only reason reading the dependency graph tells you anything.

It caught a dependency on its first run: `@tutors/cli` declared `@tutors/types` and never
imported it.

## Is dependency-cruiser now redundant?

Reasonable question, since `tests/architecture/packages.test.ts` refuses undeclared imports and
Node refuses deep ones. (pnpm does not refuse them here: the root `package.json` lists all five
packages as devDependencies, so an import a package never declared still resolves from the root
`node_modules`, and only the package test notices.) No, for two reasons:

- **A manifest says what may be imported, not what should be.** `@tutors/rules` is entitled to
  depend on `@tutors/gen` the moment somebody adds a line — easy to add, easy to wave
  through. `.dependency-cruiser.cjs` says the direction is wrong whatever the manifest says.
- **Paths outlive packages.** The real monorepo has thirty-nine packages and seven layers, and
  enforces the layers by path glob. Layers are not one-to-one with packages and never will be.
  If your only architectural vocabulary is `package.json`, you get exactly as many rules as
  you have packages.

The rules still match on paths and still resolve across package boundaries:
`@tutors/gen` cruises as `src/course/generator/index.ts`.

## Learn

`learn/` is a small Tutors course about this rung: what it adds and why, a reading order, and the
ideas behind it (modularity and workspaces, architecture rules as tests, public surfaces, one
version). `pnpm learn` validates it and builds it with this rung's own `tutors` into
`learn/html/`, which git ignores. `tests/unit/learn.test.ts` holds that it keeps doing so.

## Exercises

1. **Widen a surface on purpose.** Export something small from `@tutors/rules`. Run
   `pnpm test:architecture`, read the failure, then run `pnpm generate:api-surface` and read
   the diff. That diff is what a reviewer would see.
2. **Create a cycle.** Make `@tutors/types` import `@tutors/model`. Three gates fail and they
   say three different things. Which message would help you most at 6pm?
3. **Find the seventh package.** `@tutors/model` is 1,500 lines doing two jobs: the `Lo` tree,
   and markdown rendering. Split the markdown half out. What does `package.json` say
   afterwards that it could not say before?
4. **Write a requirement first.** Pick something `tutors validate` does not do — `--fix`
   applying the `suggestedName` already in every finding. Write the Rule, write the scenario,
   watch it fail for the right reason, then make it pass.

## Release it

As on rungs 1 and 2: one version, a `CHANGELOG.md`, and three scripts. What is new is that the
workspace has one version for all six `package.json` files, and that each package's exports are
part of the contract the version promises:

```bash
pnpm release:check    # pnpm check, then the rung-1 checks, then: is the bump big enough?
pnpm release:pack     # the demo site, tutors-json.schema.json, release notes and SHA256SUMS
pnpm release:record   # after a release, on its tag: write reports/released/ and commit it
```

The root `package.json` carries the version; every package under `src/` says `0.0.0`, and
`tests/architecture/packages.test.ts` fails if one does not, or if any package is not private.
`reports/api-surface.md` joins the comparison with the last release: an export removed or changed
needs a major release, one added needs a minor. `packageManager` pins pnpm to the version CI
uses, so an install here is the install CI does. The details are in
[docs/the-release.md](docs/the-release.md).

**Exercise.** Run `pnpm release:record` on a branch, then remove `severityOf` from the exports in
`src/course/rules/index.ts` and run `pnpm generate:api-surface`. Bump the
version to 1.1.0 with a changelog section to match, and run `node tools/release/check.ts`. It
refuses a minor. Was the export part of anyone's contract? Who would you ask, and where would you
write the answer down? Discard the branch when you are done.

## What is still not here

| Missing | Because |
|---|---|
| a build step | nothing needs one yet. Node runs the TypeScript, across package links. Rung 4 brings Vite |
| a registry, publishing a package | every package is `private` and `workspace:*`. The rung is released as a whole, on GitHub; see "Release it" |
| anything that reads tutors.json | rung 4 |
| the EARS audit | it lints Rule wording, ids and the id registry. Rung 9, with the rest of the gates about gates |
