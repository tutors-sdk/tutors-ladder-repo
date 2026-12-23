# Rung 3: architecture

Rung 3 does what rung 2 does, with the same three commands, but each folder under `src/` is now a
pnpm workspace package with one public entry point. Five packages (`@tutors/cli`, `@tutors/gen`,
`@tutors/model`, `@tutors/rules` and `@tutors/types`) declare their dependencies on each other,
and four overlapping gates check that the declarations, the imports and the allowed directions
agree. Almost no behaviour changed; what changed is that the architecture can now be wrong out
loud. A reader can run `pnpm check`, read `reports/api-surface.md` to see everything the packages
offer each other, and try the README's experiments: a deep import refused by Node, an undeclared
import refused by the checks. This document is the map of the packages, the gates and the
decisions that the split forced.

What changed since [rung 2](../../rung-02-course-format/docs/architecture.md):

- Each of `src/apps/cli`, `src/course/generator`, `src/course/model`, `src/course/rules` and
  `src/course/types` has a `package.json`, found by the workspace glob `src/**`.
- Every package exports exactly `"."`, and imports between packages use `@tutors/...` names with
  `workspace:*`.
- The kind list and media types moved from the model into `@tutors/types`
  (`kinds.ts`, `media.ts`), so the contract and the validator depend on nothing else.
- `@tutors/model` no longer re-exports the vocabulary; it fell from 85 exports to 65.
- New gates: `tests/architecture/packages.test.ts`, `knip` (`pnpm check:deadcode`), and
  `reports/api-surface.md` written by `tools/api-surface.ts`.
- The six requirements of rung 1 and seven of rung 2 moved into three Gherkin feature files in
  `tests/bdd/features/`, bound by `@amiceli/vitest-cucumber` in `tests/bdd/steps/`.
- `.dependency-cruiser.cjs` was rewritten for the package layout (see the rules below).
- One version for the workspace: the root's. Every package is at `0.0.0` and private, and
  `packageManager` pins pnpm. `reports/api-surface.md` joins the contract that `release:check`
  compares with the last release ([the-release.md](the-release.md)).

## System context

Nothing outside the program changed. The people and systems are those of rung 2; the course is
still written, built and validated on the author's machine, and the site still loads its styles
from public CDNs in the student's browser.

```mermaid
C4Context
  title System context: rung 3
  Person(author, "Course author", "Writes the course, builds and validates it")
  System(tutors, "tutors (rung 3)", "website, build and validate, as five packages")
  Person(contributor, "Contributor", "Changes a package, runs pnpm check")
  Person(student, "Student", "Reads the generated site")
  System_Ext(browser, "Web browser", "Opens html/index.html")
  System_Ext(cdn, "Public CDNs", "Styles, fonts, icons and scripts")
  Rel(author, tutors, "Runs website, build, validate")
  Rel(contributor, tutors, "Edits, regenerates, tests")
  Rel(student, browser, "Reads the course in")
  Rel(browser, cdn, "Loads from", "HTTPS")
  UpdateRelStyle(author, tutors, $offsetX="-40", $offsetY="-30")
  UpdateRelStyle(browser, cdn, $offsetX="-50", $offsetY="-45")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## Containers

Still one process at run time. The new container is a third committed artefact,
`reports/api-surface.md`, which `tools/api-surface.ts` writes and the architecture test compares
with the code. The tools import the product: `generate-golden.ts` calls `buildJson` from
`@tutors/cli`, `generate-schema.ts` takes `schemaText` from `@tutors/types`, and `api-surface.ts`
compiles each package's entry point to list what it exports.

```mermaid
C4Container
  title Containers: rung 3
  Person(author, "Course author")
  ContainerDb_Ext(folder, "Course folder", "Markdown, YAML, PDF", "What the author wrote")
  Person(contributor, "Contributor")
  System_Boundary(rung3, "tutors (rung 3)") {
    Container(tools, "tools/", "Node scripts", "generate-schema, generate-golden, api-surface")
    Container(cli, "tutors CLI", "Node 24, five workspace packages", "website, build, validate")
    ContainerDb(contract, "Committed artefacts", "JSON and Markdown", "schema, golden file, reports/api-surface.md")
    ContainerDb(out, "Build output", "html/ and json/", "website writes html/, build writes json/tutors.json")
  }
  Rel(contributor, tools, "Runs", "pnpm generate:*")
  Rel(author, cli, "Runs", "terminal")
  Rel(tools, cli, "Imports")
  Rel(tools, contract, "Regenerates")
  Rel(cli, out, "Writes")
  Rel(cli, folder, "Reads, validates")
  UpdateRelStyle(contributor, tools, $offsetX="-120", $offsetY="-60")
  UpdateRelStyle(tools, cli, $offsetX="-25", $offsetY="-25")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## Components

The part this rung changes most is the package graph itself, so the components here are the five
packages, each with its one entry point. An arrow is a declared `dependencies` entry that is also
imported, which `tests/architecture/packages.test.ts` requires to be the same set.

```mermaid
C4Component
  title Components: the five workspace packages
  Component(rules, "@tutors/rules", "src/course/rules, exports index.ts", "buildCourseTree, checkCourse, reports")
  Component(cli, "@tutors/cli", "src/apps/cli, exports tutors.ts", "buildWebsite, buildJson, validateCourse; main.ts is the bin")
  Component(types, "@tutors/types", "src/course/types, exports index.ts", "kinds, media types, tutors.json schema")
  Component(gen, "@tutors/gen", "src/course/generator, exports index.ts", "parseCourse, copyAssets, generateStaticSite")
  Component(model, "@tutors/model", "src/course/model, exports index.ts", "Course, Lo, decorateCourseTree, markdown")
  Rel(cli, rules, "validate")
  Rel(cli, gen, "website, build")
  Rel(cli, model, "loadMath")
  Rel(gen, model, "Course")
  Rel(gen, types, "kinds, assets")
  Rel(model, types, "kinds, media")
  Rel(rules, types, "loTypes, imageTypes")
  UpdateRelStyle(cli, rules, $offsetX="-20", $offsetY="-20")
  UpdateRelStyle(gen, types, $offsetX="-35", $offsetY="-20")
  UpdateRelStyle(cli, model, $offsetX="-45", $offsetY="60")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

`@tutors/rules` has no arrow to `@tutors/model`: it never needed it, which was invisible while they
were folders. Inside `@tutors/gen`, rung 1's two halves remain as `authoring/index.ts` and
`site/index.ts`, and `@tutors/gen/index.ts` re-exports `parseCourse`, `copyAssets`,
`generateStaticSite` and `findLastMatchingString`.

## The workspace and its rules

The packages by their short names, grouped by area folder. Solid arrows are the dependencies that
exist; crossed arrows are directions `.dependency-cruiser.cjs` forbids, enforced by
`pnpm check:layers` (`depcruise src tools`). The rules still match paths, and resolve through the
package links: `@tutors/gen` cruises as `src/course/generator/index.ts`.

```mermaid
flowchart TB
  subgraph toolsF["tools"]
    tools["generate-schema · generate-golden · api-surface"]
  end
  subgraph apps["src/apps"]
    cli["@tutors/cli"]
  end
  subgraph course["src/course"]
    gen["@tutors/gen"]
    rules["@tutors/rules"]
    model["@tutors/model"]
    types["@tutors/types"]
  end
  tools --> cli
  tools --> types
  cli --> gen
  cli --> rules
  cli --> model
  gen --> model
  gen --> types
  rules --> types
  model --> types
  rules -. "rules-knows-no-generator" .-x gen
  types -. "course-types-import-nothing" .-x model
  gen -. "only-cli-composes" .-x cli
  cli -. "tools-are-not-imported" .-x tools
```

| Rule | In plain words | What it forbids |
|---|---|---|
| `course-types-import-nothing` | The contract is the lowest layer | `src/course/types/` importing anything outside itself (now with no exception) |
| `course-imports-no-apps-or-ui` | Course packages do not depend on applications or presentation | `src/course/` importing `src/apps/`, `src/ui/`, `src/services/` or `src/platform/` |
| `rules-knows-no-generator` | The validator reads folders, not the generator's output | `src/course/rules/` importing `src/course/generator/` |
| `only-cli-composes` | The CLI is the only composition root | anything outside `src/apps/cli/` importing it |
| `tools-are-not-imported` | Tools are run, never imported by the product | `src/` importing `tools/` |
| `no-circular` | Cycles make layers meaningless | any import cycle |
| `no-orphans` (warning) | A module nothing imports is dead or miswired | an unimported module, except `src/apps/cli/main.ts` and `tools/` |

`course-imports-no-apps-or-ui` names `ui`, `services` and `platform`, which do not exist yet: the
rule is written against the final source areas so that later rungs inherit it.

The other gates sit beside the rules, and the overlap is deliberate (`docs/the-workspace.md`,
"Four gates, and why they overlap"):

| Gate | Catches | Enforced by |
|---|---|---|
| `package.json` and pnpm | an import of a package that is not installed where the importer can find it | pnpm's linking, at run time |
| Node's `exports` map | an import past a package's entry point (`ERR_PACKAGE_PATH_NOT_EXPORTED`) | Node at run time, and `packages.test.ts` before it |
| `tests/architecture/packages.test.ts` | a package without exactly one entry point, a deep `@tutors/x/y` import, an undeclared or unused `@tutors` dependency, a range other than `workspace:*`, a stale API-surface report | `pnpm test` |
| `knip` | a file nothing imports, a dependency nothing uses (unused exports are deliberately not checked) | `pnpm check:deadcode` |

The first row is weaker on this rung than it looks. The root `package.json` lists all five
packages as `devDependencies`, for the tests and tools, so `node_modules/@tutors/` at the rung's
root holds a link to every package, and Node's resolution walks up to it from any file under
`src/`. An undeclared import from one package to another therefore still runs; it is the
architecture test's "declares every workspace package it imports" check that refuses it. (The
rung's docs do not say this; it was checked for this document by adding an undeclared
`@tutors/model` import to `@tutors/types`, which Node loaded without complaint.)

## How it works

### Running TypeScript across package links

There is still no build. `docs/the-workspace.md` explains why that works: Node refuses to strip
types inside `node_modules`, but a workspace package is a symlink, and Node resolves the real path
first.

```mermaid
sequenceDiagram
  actor Author
  participant Node as Node 24
  participant CLI as src/apps/cli/main.ts
  participant Link as node_modules/@tutors/gen
  participant Gen as src/course/generator/index.ts
  Author->>Node: node src/apps/cli/main.ts website
  Node->>CLI: strip types, run
  CLI->>Node: import "@tutors/gen" (via tutors.ts)
  Node->>Link: resolve the package
  Link-->>Node: symlink to src/course/generator
  Node->>Node: read package.json exports "." to ./index.ts
  Node->>Node: real path is outside node_modules, so types may be stripped
  Node->>Gen: load
  Gen-->>CLI: parseCourse, copyAssets, generateStaticSite
```

`tsc --noEmit` follows the same links, so a change to `@tutors/types` fails type-checking in
`@tutors/gen` at the moment it is made.

### Proving the package graph

`packages.test.ts` reads the manifests and sources directly. Between its checks, `package.json`
becomes a description of the graph rather than a wish.

```mermaid
sequenceDiagram
  participant Test as tests/architecture/packages.test.ts
  participant FS as src/*/*/package.json
  participant Tool as tools/api-surface.ts
  participant Report as reports/api-surface.md
  Test->>FS: find every package two folders under src/
  Test->>Test: exactly the five, each exporting only "."
  Test->>Test: no import of @tutors/name/path
  Test->>Test: every @tutors import declared, every declaration imported
  Test->>Test: every @tutors range is workspace:*
  Test->>Tool: reportText()
  Tool->>Tool: a TypeScript program per entry point, list each export and its type
  Tool-->>Test: the report as it would be written
  Test->>Report: equal to the committed file?
  Test-->>Test: fail with "run pnpm generate:api-surface and read the diff"
```

### A requirement, bound both ways

Rung 1 and 2's `describe` titles became Rules in `.feature` files. The binding is strict in both
directions, so neither file can drift from the other.

```mermaid
sequenceDiagram
  participant Vitest
  participant Steps as tests/bdd/steps/website.steps.ts
  participant Cucumber as vitest-cucumber
  participant Feature as features/website.feature
  participant CLI as @tutors/cli
  Vitest->>Steps: run the steps file
  Steps->>Cucumber: loadFeature("tests/bdd/features/website.feature")
  Cucumber->>Feature: parse Rules and Scenarios
  Steps->>Cucumber: describeFeature: Rule(title), RuleScenario(name)
  Cucumber->>Cucumber: every Rule claimed? every RuleScenario known?
  alt a Rule unclaimed or a scenario unknown
    Cucumber-->>Vitest: fail
  else all matched
    Steps->>CLI: buildWebsite on a copy of the fixture
    CLI-->>Steps: exit code and files
    Steps-->>Vitest: Given, When, Then results
  end
```

## Data

The vocabulary now lives in `@tutors/types`. This diagram shows what moved and what the contract
holds; the model's `Lo` and `Course` are unchanged from [rung 1](../../rung-01-static-site/docs/architecture.md),
and the validator's `Finding` and `CourseNode` from [rung 2](../../rung-02-course-format/docs/architecture.md).

```mermaid
classDiagram
  namespace kinds_ts {
    class Properties {
      [key: string]: string
    }
    class LearningRecord {
      date: Date
      pageLoads: number
      timeActive: number
    }
    class kinds {
      simpleTypes: string[]
      loCompositeTypes: string[]
      loTypes: string[]
      preOrder: Map~string, number~
      isCompositeLo(lo) boolean
    }
  }
  namespace media_ts {
    class media {
      imageTypes: string[]
      assetTypes: string[]
    }
    class VideoIdentifier {
      service: string
      id: string
      url?: string
      externalUrl?: string
    }
    class VideoIdentifiers {
      videoid: string
      videoIds: VideoIdentifier[]
    }
    class PodcastEpisodeIdentifier {
      service: string
      id: string
    }
  }
  namespace tutors_json_ts {
    class TutorsJsonLoBase {
      type: string
      id: string
      title: string
      route: string
      videoids: TutorsJsonVideoIds
    }
    class TutorsJsonCourse {
      type: "course"
      route: "/"
      los: TutorsJsonLo[]
    }
    class TutorsJsonLo {
      los?: TutorsJsonLo or TutorsJsonStep[]
    }
    class TutorsJsonStep {
      type: "step"
    }
    class TutorsJsonVideoIds
  }
  VideoIdentifiers o-- VideoIdentifier
  TutorsJsonLoBase <|-- TutorsJsonCourse
  TutorsJsonLoBase <|-- TutorsJsonLo
  TutorsJsonCourse o-- TutorsJsonLo
  TutorsJsonLo o-- TutorsJsonStep
  TutorsJsonLoBase --> TutorsJsonVideoIds
  TutorsJsonLoBase ..> kinds : schema type enum from simpleTypes
```

`kinds` and `media` are not classes: they stand for the constants and the function each file
exports. The contract types are rung 2's, shown in brief; their full field lists are in
`src/course/types/tutors-json.ts`.

## Design decisions

### 1. One package per level-two folder, at its final path

- **Decision.** Every folder two levels under `src/` with a `package.json` is a package, and the
  workspace glob is `src/**`.
- **Context.** `docs/the-ladder.md` fixes the vocabulary: level one names the area (`apps`,
  `course`), level two the package. Later rungs add `ui`, `services` and `platform` packages.
- **Alternatives considered.** Packages under a `packages/` folder, as the real mono-repo has
  today; a glob listing each area.
- **Why.** A package appears at its rung-10 path or not at all (`docs/design/README.md`, rule 3),
  so later rungs add packages without changing the root layout.
- **Consequences.** The architecture test's package finder looks exactly two levels deep; a nested
  package (rung 8's `services/community/realtime`) needs it widened.
- **Revisited in.** Rung 4 adds `apps/reader`, `services/course` and `ui/*` under the same glob.

### 2. One door per package

- **Decision.** Each `exports` map is `{ ".": ... }` and nothing else.
- **Context.** A deep import ties a consumer to a file name (`docs/the-workspace.md`).
- **Alternatives considered.** Subpath exports, or no `exports` field (which allows any path).
- **Why.** Everything a package offers becomes a decision, recorded in
  `reports/api-surface.md`.
- **Consequences.** Node refuses deep imports at run time, and the architecture test refuses them
  in source. A test that needs an internal must get it through the entry point, which is why
  `@tutors/gen` exports `findLastMatchingString` (used only by `tests/unit/folder-typing.test.ts`).
- **Revisited in.** None up to rung 3.

### 3. The vocabulary moves to the bottom of the graph

- **Decision.** The kind list, media types and `Properties` move into `@tutors/types`, which
  imports nothing; `course-types-import-nothing` loses rung 2's named exception.
- **Context.** On rung 2 the contract imported the model's kind list. As a package dependency that
  would make anything wanting the shape of `tutors.json` install markdown-it, KaTeX and Shiki.
- **Alternatives considered.** Keeping rung 2's import with `@tutors/types` depending on
  `@tutors/model`.
- **Why.** A contract is only useful outside the repository if it can be installed on its own.
- **Consequences.** `@tutors/rules` turned out to need only `@tutors/types`, so rung 2's claim
  that the validator reads the folder, not the course, is now three lines of `package.json`.
- **Revisited in.** None up to rung 3.

### 4. A package does not re-export its dependency

- **Decision.** `model/types/index.ts` no longer has `export * from "@tutors/types"`; consumers
  import the vocabulary from `@tutors/types` directly.
- **Context.** The first API-surface report showed 85 exports from `@tutors/model`, most of them
  `@tutors/types` passing through.
- **Alternatives considered.** Keeping the re-export for convenience.
- **Why.** A re-export makes the dependency's surface the package's own, reachable two ways for
  ever, and undoes the boundary just drawn.
- **Consequences.** Three consumers had to say which package they wanted; the model offers 65
  names.
- **Revisited in.** None up to rung 3.

### 5. Dependency-cruiser stays, and still matches paths

- **Decision.** The layer rules remain in `.dependency-cruiser.cjs`, over paths, beside the
  manifests.
- **Context.** The README's question: pnpm refuses undeclared imports and Node refuses deep ones,
  so the rules might look redundant. (Inside this workspace the first half is really the
  architecture test's job; see the note under the gates above.)
- **Alternatives considered.** Relying on manifests alone.
- **Why.** A manifest says what may be imported, not what should be: anyone can add a dependency
  line. Layers are not one-to-one with packages, and the real mono-repo enforces its layers by
  path glob (README, "Is dependency-cruiser now redundant?").
- **Consequences.** The rules were rewritten for the package layout. Rung 2's
  `generator-site-knows-no-authoring` is not among them, so the split inside `@tutors/gen` is now
  held by convention only (the README and `the-workspace.md` do not say why; this is an
  observation from the config).
- **Revisited in.** Rung 4 extends the rules to the new `ui` and `services` areas and brings the
  split back as a `site-knows-no-authoring` rule.

### 6. Generate, commit, gate, for the API surface

- **Decision.** `tools/api-surface.ts` lists every export of each entry point with its inferred
  type, writes `reports/api-surface.md`, and the architecture test fails when the file is stale.
- **Context.** A `package.json` says what a package depends on; nothing says what it offers.
- **Alternatives considered.** One report per package, as the real repository keeps under `etc/`
  (named in the tool's header as the same idea at larger scale).
- **Why.** Widening a surface should appear in a diff where a reviewer can ask about it. It is the
  same pattern as rung 2's schema and golden file.
- **Consequences.** The test builds five TypeScript programs and is the slowest in the suite; it
  is given 30 seconds.
- **Revisited in.** None up to rung 3.

### 7. Requirements move into Gherkin, bound both ways

- **Decision.** The thirteen requirements live as `Rule:`s in `tests/bdd/features/*.feature`,
  tagged `@rule-NNNN` and `@ears-...`, bound by `@amiceli/vitest-cucumber`.
- **Context.** Rung 1 deferred the `.feature` file to "the rung that earns the runner".
- **Alternatives considered.** Keeping requirements as `describe` titles.
- **Why.** The runner makes a Rule nothing claims, or a scenario nothing names, fail. Step reuse
  turns repeated assertions into tables a reviewer can read.
- **Consequences.** Housekeeping tests that are not requirements (the generator seam, the rule
  catalogue) moved to `tests/unit/seams.test.ts`.
- **Revisited in.** Rung 9 (planned) brings the EARS audit that lints the sentences.

### 8. Still no build step

- **Decision.** Packages export `.ts` files and nothing compiles them.
- **Context.** Node strips types from files whose real path is outside `node_modules`, and pnpm
  links workspace packages as symlinks.
- **Alternatives considered.** Compiling each package with `tsc`.
- **Why.** Nothing needs a build yet, and every file a reader opens is the file that runs.
- **Consequences.** Every package is `private` with `workspace:*` ranges; there is nothing to
  publish.
- **Revisited in.** Rung 4 brings Vite with the browser. Nothing is published to a registry on
  any rung; the rung is released as a whole on GitHub, with one version at its root
  ([the-release.md](the-release.md)).

## For contributors

Start with [the-workspace.md](the-workspace.md), then `reports/api-surface.md`. The format and
contract are in [the-format.md](the-format.md) and [the-contract.md](the-contract.md).

| Command | What it proves |
|---|---|
| `pnpm check:types` | `tsc --noEmit` across the packages and tests, through the workspace links |
| `pnpm check:layers` | the seven dependency-cruiser rules over `src/` and `tools/` |
| `pnpm check:deadcode` | knip: no unused file, no unused dependency |
| `pnpm test` | unit, Gherkin requirement, contract and architecture tests |
| `pnpm test:architecture` | the package graph and the API-surface report on their own |
| `pnpm generate:api-surface` | rewrites the report after a deliberate change to a surface |
| `pnpm check` | types, layers, dead code and tests, in that order |
| `pnpm release:check` | `pnpm check`, then that the version, changelog, licence and privacy allow a release, and that the bump is big enough for the change to the contract and the API surface since `reports/released/` |
| `pnpm release:pack` | writes the demo site as a reproducible zip, the schema, the release notes and `SHA256SUMS` into `release-artefacts/` |
| `pnpm release:record` | after a release: writes its contract into `reports/released/`, to be committed |

Which test guards which boundary:

- `tests/architecture/packages.test.ts` guards the manifests, the entry points and the surface,
  and that the root holds the only version and every package is private.
- `tests/bdd/features/developer/release.feature` (Rules 0064 to 0068) guards a release;
  `tests/unit/release.test.ts` and `release-contract.test.ts` the parts of `tools/release/`.
- `.dependency-cruiser.cjs` guards the directions, whatever the manifests allow.
- `knip.json` guards against dead files and unused dependencies across the workspace.
- `tests/contract/schema.test.ts` and `tests/bdd/features/build.feature` guard `tutors.json`, as on
  rung 2.

Mistakes the checks catch: adding `export` to a helper (stale API-surface report); importing
`@tutors/rules/tree.ts` (deep import); importing a package you have not declared, or declaring one
you do not import (architecture test); making `@tutors/types` import `@tutors/model` (the README's
second exercise: `course-types-import-nothing`, `no-circular` and the architecture test's
undeclared-dependency check all fail, each with a different message); importing the generator from
a rule; and a Rule in a feature file that no step claims.

## Deliberately left out

| Not here | Arrives in |
|---|---|
| A browser, a build step (Vite) and anything that reads `tutors.json` | rung 4 |
| `ui/`, `services/` and `platform/` packages | rung 4 onward |
| Publishing a package to a registry | no rung: a rung is released as a whole, on GitHub ([the-release.md](the-release.md)) |
| The EARS audit of requirement wording | rung 9 (planned) |
| `quiz`, `notebook`, `whiteboard` | rung 8 |
