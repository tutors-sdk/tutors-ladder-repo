# The workspace at rung 3

Rung 2 had three folders under `src/format/` and the arrows between them drawn in a comment.
Rung 3 gives each one a `package.json`.

Almost nothing moved. Almost no code changed. And yet three things about the architecture
turned out to be wrong, because a folder boundary is a suggestion and **a package boundary
has a dependency list, and a dependency list can be wrong out loud.**

## The three things the split found

### 1. The contract was dragging a markdown renderer behind it

On rung 2, `format/schema/` read the list of learning-object kinds out of `format/model/`.
One import, apparently harmless.

As packages it is not harmless at all. `@tutors/model` depends on markdown-it, KaTeX, Shiki
and eight markdown plugins. So anything that merely wanted to know *the shape of tutors.json*
— a validator in CI, a tool written in Go, a script checking a published course — would be
installing a markdown renderer to find out.

So the vocabulary moved to the bottom of the graph as `@tutors/types`, which depends on
nothing at all. The contract is now something you can install on its own, which is the only
form in which a contract is useful to anybody outside this repository.

### 2. The validator did not need the model

Once the vocabulary moved, `@tutors/rules` turned out to need only `@tutors/types`. It has no
dependency on `@tutors/model` whatsoever — it never had, but as folders there was no way to
notice.

That makes the design claim of rung 2 visible in a file: *the validator reads the folder, not
the course*. On rung 2 that was a sentence in a comment and a dependency-cruiser rule. Here
it is three lines of `package.json` that could not say otherwise.

### 3. The model was re-exporting its own dependency

The very first run of `tools/api-surface.ts` reported **85 exports from `@tutors/model`** —
most of them the whole of `@tutors/types` passing straight through, because
`model/types/index.ts` still had `export * from "@tutors/types"` where it used to have
`export * from "./type-utils.ts"`.

A package that re-exports its dependency makes that dependency's surface its own. Every
consumer can now reach the vocabulary two ways, both supported for ever, and the boundary the
split just created is undone by one line. Removing it took the model to 65 exports and forced
three consumers to say which of the two packages they actually wanted — which is exactly the
information the import list is supposed to carry.

## No build step, still

This is the part that surprises people, so it is worth stating plainly: **the packages are
TypeScript, and nothing compiles them.**

```jsonc
// src/format/types/package.json
{ "name": "@tutors/types", "exports": { ".": "./index.ts" } }
```

```bash
node src/cli/main.ts website     # works
```

Node refuses to strip types from files inside `node_modules` — packages are supposed to ship
JavaScript. But pnpm links a workspace package as a *symlink*, and Node resolves a module to
its real path before deciding anything. The real path of `@tutors/types` is
`src/format/types/index.ts`, which is not inside `node_modules`, so type stripping applies and
the import just works.

`tsc --noEmit` follows the same links and type-checks across the boundary, so a change to
`@tutors/types` breaks `@tutors/gen` at the point you make it. The build step arrives on rung
4, with a browser that needs one.

## One door per package

```jsonc
"exports": { ".": "./index.ts" }
```

That single line is the most consequential thing in each manifest. With it, this fails:

```ts
import { kindOf } from "@tutors/rules/tree.ts";
//  Error [ERR_PACKAGE_PATH_NOT_EXPORTED]
```

A deep import ties a consumer to a *file name*. Rename `tree.ts` and you have broken someone
who never agreed to depend on it. With one door, everything a package offers is a decision,
and `reports/api-surface.md` is the record of that decision.

`tests/architecture/packages.test.ts` checks the exports map too, so the rule is stated before
anyone runs anything — and because the test is in the repository, the reason is next to it.

## Four gates, and why they overlap

| | catches |
|---|---|
| `package.json` + pnpm | importing a package you did not declare |
| Node's `exports` map | importing past an entry point |
| `tests/architecture/packages.test.ts` | a declared dependency nothing uses · an undeclared one something imports · a stale api-surface report |
| `.dependency-cruiser.cjs` | an import in the wrong *direction*, whatever the manifests say |
| `knip` | a file nothing imports · a dependency nothing uses |

The overlap is deliberate, and the fourth row is the one worth defending. A manifest says what
*may* be imported. `@tutors/gen` is entitled to depend on `@tutors/static` the moment somebody
adds a line — and that is a line that is easy to add and easy to wave through. The
dependency-cruiser rule says the direction is wrong whatever the manifest says.

That is also why dependency-cruiser still matches on **paths** rather than on package names,
and why the real Tutors monorepo does the same with thirty-nine packages and seven layers.
Layers are not one-to-one with packages and never will be. If your only architectural
vocabulary is `package.json`, you can have exactly as many rules as you have packages.

## Where the composition root lives

`src/cli` is the sixth package, and it is the only one at level 1. That is deliberate, and it
took the package split to see why.

`docs/REPO-STRUCTURE-PROPOSAL.md` originally named four concerns — format, authoring, reading,
community — and put the CLI inside `authoring`. That reads fine until you try it. The four
names are **pipeline stages**: the diagram is a pipeline, the runtime table is per stage, and
level 2 is the architecture within a stage. A composition root is not a stage. It is the thing
that sequences the stages, and it is defined by seeing all of them.

Putting it in `authoring/` has a price you can measure. `src/cli/tutors.ts` imports
`@tutors/static`, so `authoring/` would import `reading/`, and this would need a carve-out:

```js
// what filing the CLI under authoring would cost
from: { path: "^src/authoring/", pathNot: "^src/authoring/cli/" }
```

That is `authoring-knows-no-html` — rung 1's headline claim, and the first gate a reader of
this ladder meets. Trading it for one fewer entry at level 1 is a bad trade. So the rule is:

> **A composition root lives in the concern it serves. When it serves all of them, it lives at
> level 1.**

Which is why the workspace glob needs no exception at all:

```yaml
packages:
  - "src/**"
```

A package is a folder under `src/` with a `package.json`. The glob now says what was always
true, and `src/cli` is covered by the same line as the other five.

The rule also settles the apps that arrive later. `reader` and `catalogue` each serve one
stage and go to `src/reading/`, exactly where the structure proposal already puts them. The
CLI is the only thing in the repository that spans every stage, so it is the only thing at
level 1 that is not a concern.

**The real repository has no answer to copy here.** `packages/jsr/tutors-cli` depends on
`tutors-lite`, the static generator — and `.dependency-cruiser.cjs` puts *every*
`packages/jsr/*` in one `foundation` layer, so the CLI and the generator sit together and the
authoring/reading seam is not expressed on the JSR side at all. That seam is this ladder's
invention. A good one, and this is what it costs to keep.
