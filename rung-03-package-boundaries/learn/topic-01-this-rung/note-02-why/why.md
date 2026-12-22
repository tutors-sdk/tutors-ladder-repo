---
icon:
  type: mdi:help-circle-outline
  color: "#00979b"
---

# Why it matters

A folder boundary is a suggestion. A package boundary has a dependency list, and a dependency
list can be wrong out loud.

## What rung 2 left open

Rung 2 already had the right folders: `course/types`, `course/model`, `course/rules` and
`course/generator`. The arrows between them were drawn in a comment and checked by
dependency-cruiser. But any file could still import any other file by a relative path, and
nothing in the repository said, in one place a reader could check, what each part needed from
the others. The architecture was a description, and a description cannot be wrong in a way
anything notices.

One example: on rung 2, `course/types`, the contract, imports the list of learning-object kinds
from `course/model`, and the layer rules allow it as a named exception. One import, and it looks
harmless.

## What a package makes visible

Turning a folder into a package forces three statements that a folder never has to make:

1. **What it depends on.** A `dependencies` list, which the architecture test now holds equal to
   what the package actually imports.
2. **What it offers.** One entry point, and a committed report of every name exported from it.
3. **Who may reach it.** Only importers that declare it, and only through its front door.

Written down, the statements were checked, and three of them turned out to be wrong.

**The contract was dragging a markdown renderer behind it.** `@tutors/model` depends on
markdown-it, KaTeX, Shiki and a set of markdown plugins. If `@tutors/types` had kept rung 2's
import, anything that only wanted the shape of `tutors.json` (a validator in CI, a tool in
another language, a script checking a published course) would install a markdown renderer to
find out. So the vocabulary moved into `@tutors/types` (`kinds.ts`, `media.ts`), which now depends
on nothing. A contract is only useful outside the repository if it can be installed on its own.

**The validator never needed the model.** Once the vocabulary moved, `@tutors/rules` needed only
`@tutors/types`. Rung 2's design claim, that the validator reads the folder and not the course,
went from a sentence in a comment to three lines of `package.json`.

**The model re-exported its own dependency.** The first run of `tools/api-surface.ts` counted 85
exports from `@tutors/model`, most of them `@tutors/types` passing straight through one
`export *`. A package that re-exports a dependency makes that dependency's surface its own, so
every consumer can reach the same names two ways and the new boundary is undone. Removing the
line took the model to 65 exports and made three consumers say which package they wanted.

## Why overlapping gates

Each gate catches a different mistake, and the overlap is deliberate. A manifest says what *may*
be imported: anyone can add `"@tutors/gen": "workspace:*"` to the rules package and the
manifest checks will agree. Only the dependency-cruiser rule `rules-knows-no-generator` says that
direction is wrong whatever the manifest says. In the other direction, the root `package.json`
lists all five packages for the tests and tools, so an import a package never declared still
resolves from the root `node_modules`. Node does not refuse it; the architecture test does.

## What this rung leaves open

There is still no browser in which to see a course, and no build step. Rung 4 brings both. Every
package is still `private`, with nothing to publish.
