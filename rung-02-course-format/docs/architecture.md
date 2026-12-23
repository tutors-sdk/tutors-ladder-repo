# Rung 2: architecture

Rung 2 is still one Node program, but the course now leaves it. Beside rung 1's `tutors website`
there are two new commands: `tutors build` writes the course as `json/tutors.json`, and
`tutors validate` checks a course folder against eight rules and reports findings. A JSON Schema,
generated from TypeScript and committed, makes the shape of `tutors.json` a published contract, and
two contract tests (a drift gate on the schema and a golden file of the generator's output) keep
the copies honest. A reader can build and validate the fixture courses in `tests/fixtures/`, break
one on purpose, and watch the validator name the folder at fault. This document is the map: what
the two new commands touch, which imports are allowed, and why.

What changed since [rung 1](../../rung-01-static-site/docs/architecture.md):

- Two commands, `build` and `validate`, in `src/apps/cli/main.ts` and `tutors.ts`.
- `src/course/types/`: the `tutors.json` types, the schema written beside them, and the generated
  `tutors-json.schema.json`.
- `src/course/rules/`: eight validation rules with permanent ids (V001 to V012), their own folder
  tree, and text and JSON reports.
- `tools/`: `generate-schema.ts` and `generate-golden.ts`, the first code that is run by a
  developer rather than shipped.
- `tests/contract/`: the schema drift gate and the golden file; `tests/support/` for course
  builders.
- Two new dependency rules, and `tools/` is now cruised too. `course/model` and
  `course/generator` are unchanged from rung 1, file for file.
- `tools/release/`: the release scripts from rung 1, with the contract comparison
  (`contract.ts`) and `release:record`; see [the-release.md](the-release.md).

## System context

The people are the same as on rung 1. What is new is that the course is now a file other programs
could read, but no such program exists on this rung, so the diagram does not invent one: the
first reader of `tutors.json` is rung 4's browser app.

```mermaid
C4Context
  title System context: rung 2
  Person(author, "Course author", "Writes the course, builds and validates it")
  System(tutors, "tutors (rung 2)", "website, build and validate")
  Person(contributor, "Contributor", "Changes rules or the contract, runs pnpm check")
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

Still one process, now with three outputs. `html/` is rung 1's site, `json/` is new, and the
findings go to standard output. The course folder belongs to the author, not to the program,
so it sits outside the boundary. The two committed artefacts, the schema and the golden file, are
data stores of the repository rather than of a run; the developer tools write them.

```mermaid
C4Container
  title Containers: rung 2
  Person(author, "Course author")
  ContainerDb_Ext(folder, "Course folder", "Markdown, YAML, PDF", "What the author wrote")
  Person(contributor, "Contributor")
  System_Boundary(rung2, "tutors (rung 2)") {
    Container(tools, "tools/", "Node scripts", "generate-schema.ts, generate-golden.ts")
    Container(cli, "tutors CLI", "Node 24, TypeScript", "website, build, validate")
    ContainerDb(contract, "Committed contract", "JSON", "tutors-json.schema.json, golden/minimal-course.json")
    ContainerDb(out, "Build output", "html/ and json/", "website writes html/, build writes json/tutors.json, each with assets")
  }
  Rel(contributor, tools, "Runs", "pnpm generate:*")
  Rel(author, cli, "Runs", "terminal")
  Rel(tools, cli, "buildJson")
  Rel(tools, contract, "Regenerates")
  Rel(cli, out, "Writes")
  Rel(cli, folder, "Reads, validates")
  UpdateRelStyle(contributor, tools, $offsetX="-120", $offsetY="-60")
  UpdateRelStyle(tools, cli, $offsetX="-30", $offsetY="-25")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## Components

The part this rung adds is the contract and the validator, both under `src/course/`. Rules are
pure functions over a tree the validator builds for itself; only `tree.ts` touches the disk, and
`checkCourse` is handed a `read` function rather than opening files.

```mermaid
C4Component
  title Components: course/types and course/rules
  Container_Boundary(cliB, "apps/cli") {
    Component(root, "tutors.ts", "Composition root", "buildJson, validateCourse")
  }
  Container_Boundary(rulesB, "course/rules") {
    Component(report, "report.ts", "Output", "textReport, jsonReport, exitCodeFor")
    Component(checks, "checks.ts", "Pure rules", "checkCourse runs v001 to v012")
    Component(finding, "finding.ts", "Catalogue", "ruleCatalogue, severityOf, Finding")
    Component(tree, "tree.ts", "Folder reader", "buildCourseTree: every folder, nothing pruned")
  }
  Container_Boundary(typesB, "course/types") {
    Component(tj, "tutors-json.ts", "Types + schema", "TutorsJsonCourse and TUTORS_JSON_SCHEMA")
    ComponentDb(schema, "tutors-json.schema.json", "Generated", "Committed, checked for drift")
  }
  Container_Boundary(modelB, "course/model") {
    Component(kinds, "types/", "Vocabulary", "type-utils.ts: loTypes, simpleTypes; media-types.ts: imageTypes")
  }
  Rel(root, tree, "buildCourseTree")
  Rel(root, checks, "checkCourse")
  Rel(root, report, "report, exit code")
  Rel(checks, finding, "finding()")
  Rel(tree, kinds, "loTypes, imageTypes")
  Rel(tj, kinds, "simpleTypes")
  Rel(tj, schema, "schemaText()")
  UpdateRelStyle(root, report, $offsetX="-60", $offsetY="-25")
  UpdateRelStyle(tj, kinds, $offsetX="-40", $offsetY="-25")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="2")
```

`tree.ts` imports through `course/model/index.ts`; `tutors-json.ts` imports `type-utils.ts`
directly, which is the single file the `course-types-import-nothing` rule lets it reach. Note what
has no arrow: nothing in `src/` imports `course/types`. `buildJson` writes `JSON.stringify(course)`,
and the contract is enforced from outside: requirement 0008 validates the output with Ajv, and
`tests/contract/schema.test.ts` checks the committed schema against the one
`tools/generate-schema.ts` would write.

## The workspace and its rules

Still no workspace packages and no `@tutors/...` names: one `package.json`, and folders whose
directions are rules in `.dependency-cruiser.cjs`, enforced by `pnpm check:layers`
(`depcruise src tools`). Solid arrows are imports that exist; crossed arrows are forbidden.

```mermaid
flowchart TB
  subgraph tools["tools"]
    gs["generate-schema.ts"]
    gg["generate-golden.ts"]
  end
  subgraph apps["src/apps"]
    cli["cli"]
  end
  subgraph course["src/course"]
    rules["rules"]
    subgraph generator["generator"]
      authoring["authoring"]
      site["site"]
    end
    types["types"]
    model["model"]
  end
  gg --> cli
  gs --> types
  cli --> generator
  cli --> rules
  cli --> model
  authoring --> model
  site --> model
  rules --> model
  types -- "type-utils.ts only" --> model
  rules -. "course-rules-knows-no-generator" .-x generator
  site -. "generator-site-knows-no-authoring" .-x authoring
  model -. "course-model-imports-nothing" .-x generator
```

| Rule | In plain words | What it forbids |
|---|---|---|
| `course-model-imports-nothing` | The model is the base of the product graph | `src/course/model/` importing `src/apps/` or `src/course/generator/` |
| `course-rules-knows-no-generator` | The validator reads folders, not the generator's output | `src/course/rules/` importing `src/course/generator/` |
| `course-types-import-nothing` | The contract stays plain data | `src/course/types/` importing anything outside itself except `src/course/model/types/type-utils.ts` |
| `generator-site-knows-no-authoring` | Rendering never reads the author's files | `site/` importing `authoring/` |
| `only-cli-composes` | The CLI is the composition root; tools may run it as a person would | anything outside `src/apps/cli/` and `tools/` importing the CLI |
| `no-circular` | Cycles make layers meaningless | any import cycle |
| `no-orphans` (warning) | A module nothing imports is dead or miswired | an unimported module other than `main.ts` |

The exception in `course-types-import-nothing` is allowed by name, not by pattern, and the
comment above the rules says why: it looks harmless while these are folders, and rung 3 finds out
what it costs.

## How it works

### Building tutors.json

`buildJson` in `src/apps/cli/tutors.ts` is `buildWebsite` with one line missing: it never calls
`decorateCourseTree`. Requirement 0009 (`tests/bdd/build.test.ts`) asserts that absence field by
field.

```mermaid
sequenceDiagram
  actor Author
  participant Root as tutors.ts
  participant Gen as course/generator
  participant FS as json/
  Author->>Root: tutors build
  Root->>Root: course.md exists?
  Root->>Gen: parseCourse(folder)
  Gen-->>Root: [Course, LearningResource]
  Note over Root: no decorateCourseTree: no courseId, indexes or walls
  Root->>FS: write tutors.json = JSON.stringify(course)
  Root->>Gen: copyAssets(lr, json/)
  Gen->>FS: PDFs, images, archives
  Root-->>Author: exit 0
```

The file holds what the folder said and nothing a particular reader would add. Where the
generator cannot know something, it leaves a hole: images are written as
`https://{{COURSEURL}}/...` for whoever publishes the course to fill in.

### Validating a folder

`validateCourse` never parses or renders. That is why it can run on a course too broken to
build, and why it can report a folder the generator would silently drop.

```mermaid
sequenceDiagram
  actor Author
  participant Main as main.ts
  participant Root as tutors.ts
  participant Tree as rules/tree.ts
  participant Checks as rules/checks.ts
  participant Report as rules/report.ts
  Author->>Main: tutors validate [folder] [--format json] [--strict]
  Main->>Main: parseValidate(args)
  Main->>Root: validateCourse(folder, options)
  Root->>Tree: buildCourseTree(folder)
  Tree-->>Root: every folder, typed by its name, nothing pruned
  Root->>Checks: checkCourse(tree, read)
  Checks-->>Root: Finding[] (severity from the catalogue)
  Root->>Report: textReport or jsonReport
  Report-->>Author: one line per finding, then a verdict
  Root->>Report: exitCodeFor(findings)
  Note over Root: 1 only for errors, or for any finding with --strict
```

### Changing the contract

The schema exists twice, as TypeScript and as JSON, and the golden file records the generator's
output. A change to the generator therefore shows up in review in up to three places, each with a
failure message that says what to run.

```mermaid
sequenceDiagram
  actor Contributor
  participant TJ as course/types/tutors-json.ts
  participant GS as tools/generate-schema.ts
  participant GG as tools/generate-golden.ts
  participant Test as pnpm test:contract
  Contributor->>TJ: declare the new field in the types and the schema
  Contributor->>GS: pnpm generate:schema
  GS->>GS: write tutors-json.schema.json from schemaText()
  Contributor->>GG: pnpm generate:golden
  GG->>GG: buildJson on a copy of minimal-course, write the golden file
  Contributor->>Test: run
  Test->>Test: committed schema equals schemaText()?
  Test->>Test: generator output equals the golden file, twice over?
  Test-->>Contributor: pass, and both diffs are in the commit for review
```

## Data

Two sets of types arrive on this rung. The contract types (`src/course/types/tutors-json.ts`)
describe the file, and are deliberately not the model's `Lo` and `Course`, which carry fields
only a decorated course has. The validator's types (`src/course/rules/finding.ts` and `tree.ts`)
describe a folder and what is wrong with it. The model itself is rung 1's.

```mermaid
classDiagram
  namespace contract {
    class TutorsJsonLoBase {
      type: string
      id: string
      title: string
      summary: string
      contentMd: string
      frontMatter: Record
      route: string
      img: string
      imgFile: string
      video: string
      videoids: TutorsJsonVideoIds
      hide: boolean
      authLevel: number
    }
    class TutorsJsonCourse {
      type: "course"
      route: "/"
      los: TutorsJsonLo[]
      properties?: Record
      calendar?: Record
      enrollment?: Record
    }
    class TutorsJsonLo {
      los?: TutorsJsonLo or TutorsJsonStep[]
      pdf?: string
      pdfFile?: string
      archiveFile?: string
      episode?: service and id
    }
    class TutorsJsonStep {
      type: "step"
      id: string
      title: string
      shortTitle: string
      contentMd: string
      route: string
    }
    class TutorsJsonVideoIds {
      videoid: string
      videoIds: service, id, url, externalUrl[]
    }
  }
  namespace validator {
    class CourseNode {
      name: string
      path: string
      kind: string or null
      files: CourseFile[]
      children: CourseNode[]
    }
    class CourseFile {
      name: string
      path: string
      size: number
    }
    class Finding {
      rule: RuleId
      severity: Severity
      path: string
      message: string
      suggestedName?: string
    }
    class RuleInfo {
      id: RuleId
      severity: Severity
      summary: string
    }
  }
  TutorsJsonLoBase <|-- TutorsJsonCourse
  TutorsJsonLoBase <|-- TutorsJsonLo
  TutorsJsonCourse o-- TutorsJsonLo
  TutorsJsonLo o-- TutorsJsonStep
  TutorsJsonLoBase --> TutorsJsonVideoIds
  CourseNode o-- CourseNode : children
  CourseNode o-- CourseFile
  Finding ..> RuleInfo : severity from
```

`RuleId` is the union `"V001" | "V002" | "V003" | "V004" | "V005" | "V007" | "V008" | "V012"`, and
`Severity` is `"error" | "warn" | "info"`. `CourseTree` is an alias for the root `CourseNode`.

## Design decisions

### 1. tutors.json is the course before any reader decorates it

- **Decision.** `buildJson` serialises the `Course` straight from `parseCourse`, without
  `decorateCourseTree` (requirement 0009).
- **Context.** Decoration adds `courseId`, `courseUrl`, the indexes and the walls: what a reader
  needs to draw pages.
- **Alternatives considered.** Writing the decorated course, which is what `buildWebsite` renders.
  `docs/the-contract.md` names it and rejects it.
- **Why.** Writing one reader's view into the file makes every later reader pretend to be the
  first. The file should be the course.
- **Consequences.** Every reader must decorate for itself; the schema can describe a small,
  stable shape.
- **Revisited in.** Rung 4, whose `services/course` fetches `tutors.json` and decorates it in the
  browser.

### 2. The contract is written once and generated once: generate, commit, gate

- **Decision.** `tutors-json.ts` holds the TypeScript types and the schema object together;
  `pnpm generate:schema` writes `tutors-json.schema.json`, which is committed, and
  `tests/contract/schema.test.ts` fails when they differ.
- **Context.** TypeScript is needed for this program; plain JSON Schema for tools in other
  languages.
- **Alternatives considered.** Two hand-written copies; generating the schema at build time and
  not committing it. (The docs reject the first explicitly; the second is implied by "committed
  so it appears in a diff".)
- **Why.** A generated file in the diff is reviewable, and a drift test turns "remember to
  regenerate" into a failure with instructions.
- **Consequences.** The schema is strict (`unevaluatedProperties: false`) on learning objects and
  open on `frontMatter` and `properties`, the author's own keys. A new generator field fails 0008
  until the contract declares it.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md) applies the same pattern a third
  time, to the API surface of each package.

### 3. A golden file makes generator output visible in review

- **Decision.** `tests/contract/golden/minimal-course.json` is the generator's output for the
  minimal fixture, committed; `pnpm generate:golden` rewrites it.
- **Context.** A schema says what may be written, not what is.
- **Alternatives considered.** Snapshot tests that regenerate on demand (the contract document
  says the file "is not a snapshot to be regenerated when red").
- **Why.** Any change to the output appears as a diff a reviewer can question.
- **Consequences.** The course id is the folder's name, so `tests/support/courses.ts` copies a
  fixture into a temporary folder of the same name, and a second test checks the output is stable
  across two runs.
- **Revisited in.** None up to rung 3.

### 4. The validator reads the folder, not the generator's Course

- **Decision.** `course/rules/tree.ts` builds its own tree of every folder, and
  `course-rules-knows-no-generator` forbids importing the generator.
- **Context.** The most useful finding is "this folder is not in your course" (V002), and
  `parseCourse` has already thrown that folder away.
- **Alternatives considered.** Validating the parsed `Course` or `tutors.json`.
- **Why.** The evidence is only in the folder. Sharing the kind list from `course/model` keeps the
  two trees typing folders identically, which is the one thing that must not drift.
- **Consequences.** Two folder walkers exist; `tree.ts` documents that it mirrors the generator's
  case-sensitive prefix matching.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md), where `@tutors/rules` depends on
  `@tutors/types` only.

### 5. Rules carry permanent ids and their own severity

- **Decision.** Eight rules from the real `course-rules` catalogue, keeping their ids; severity is
  in `ruleCatalogue` and `finding()` reads it from there; only errors fail the exit code unless
  `--strict`.
- **Context.** Authors, docs and CI quote rule ids.
- **Alternatives considered.** Letting each call site choose a severity.
- **Why.** An id that never changes can be searched for; a severity no caller can override keeps
  every output format in agreement; a linter that fails on warnings gets turned off.
- **Consequences.** Messages are written for lecturers, and a test in
  `tests/bdd/validate.test.ts` fails if a rule summary uses developer vocabulary. Report formats can be added in `report.ts` without touching a rule.
- **Revisited in.** None up to rung 3.

### 6. The contract borrows the kind list from the model, by name

- **Decision.** `tutors-json.ts` imports `simpleTypes` from `course/model/types/type-utils.ts`, and
  `course-types-import-nothing` allows that one file.
- **Context.** The schema's `type` enumeration needs the kinds, and they live in the model.
- **Alternatives considered.** Moving the list into `course/types`. The repair design
  (`docs/design/README.md`, L0) proposed exactly that; the rung as built allows the import by name
  instead.
- **Why.** The config comment says it looks harmless while these are folders. That it is a
  deliberate, visible weakening is the README's point ("A gate changed its name, deliberately").
- **Consequences.** As folders, nothing shows the cost. As packages it would make the contract
  depend on markdown-it, KaTeX and Shiki.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md), which moves the vocabulary to the
  bottom of the graph as `@tutors/types`.

### 7. Tools may run the CLI; the product may not import it

- **Decision.** `only-cli-composes` exempts `tools/`, so `tools/generate-golden.ts` calls
  `buildJson` directly.
- **Context.** The golden file must be exactly what `tutors build` writes. The repair design
  (`docs/design/README.md`, L0) records the fix: "allow `tools/` to call the composition root".
- **Alternatives considered.** Spawning the CLI as a process, or duplicating `buildJson`'s steps.
  (Inferred: not discussed in the docs.)
- **Why.** A tool is a person at a terminal; calling the root is what a person does.
- **Consequences.** `check:layers` now cruises `tools/` as well as `src/`.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md) adds `tools-are-not-imported`, the
  other direction.

### 8. Validation is a command, not an application

- **Decision.** `tutors validate` is a CLI command; argument parsing is a hand-written switch.
- **Context.** `main.ts`: "A CLI framework is a dependency you adopt when the flags outgrow a
  switch statement, and these have not."
- **Alternatives considered.** A separate validator application; yargs or commander.
- **Why.** Three commands and three flags do not justify either.
- **Consequences.** The validator shares a process, and a `package.json`, with the generator.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md) gives the rules their own package;
  the browser validator application arrives at rung 10.

## For contributors

Start with [the-contract.md](the-contract.md), then `src/course/rules/tree.ts` and `checks.ts`.
The format is in [the-format.md](the-format.md).

| Command | What it proves |
|---|---|
| `pnpm check:types` | `tsc --noEmit` across `src/`, `tests/` and `tools/` |
| `pnpm check:layers` | the seven dependency-cruiser rules, over `src/` and `tools/` |
| `pnpm test` | unit, requirement and contract tests |
| `pnpm test:contract` | the schema drift gate and the golden file on their own |
| `pnpm check` | types, layers and tests, in that order |
| `pnpm release:check` | `pnpm check`, then that the version, changelog, licence and privacy allow a release, and that the bump is big enough for the change to the contract since `reports/released/` |
| `pnpm release:pack` | writes the demo site as a reproducible zip, the schema, the release notes and `SHA256SUMS` into `release-artefacts/` |
| `pnpm release:record` | after a release: writes its contract into `reports/released/`, to be committed |

Which test guards which boundary:

- `tests/contract/schema.test.ts` guards the two copies of the schema, and the generator's output
  against the golden file.
- `tests/bdd/build.test.ts` guards the contract from the reader's side: 0008 validates real output
  with Ajv, 0009 asserts the decorated fields are absent.
- `tests/bdd/validate.test.ts` guards the validator's promises: 0010 to 0013 on exit codes, JSON
  output and a folder that is not a course, plus the check that rule summaries are written for a
  lecturer.
- `tests/unit/rules.test.ts` tests every rule against a course that breaks it and one that does
  not.
- `tests/bdd/release.test.ts` guards a release: 0064 to 0066 as on rung 1, and 0067 (a bump too
  small for the change to the contract is refused); `tests/unit/release.test.ts` and
  `release-contract.test.ts` the parts of `tools/release/`.
- `.dependency-cruiser.cjs` guards the directions, above all `course-rules-knows-no-generator`.

Mistakes the checks catch: adding a field to a learning object without declaring it (0008 and the
golden file fail with different messages), editing the schema JSON by hand (drift gate), importing
the generator from a rule, and letting a decorated field leak into `tutors.json` (0009).

## Deliberately left out

| Not here | Arrives in |
|---|---|
| Anything that reads `tutors.json` | rung 4 |
| Workspace packages and their gates | [rung 3](../../rung-03-package-boundaries/docs/architecture.md) |
| Gherkin `.feature` files | [rung 3](../../rung-03-package-boundaries/docs/architecture.md) |
| `--fix`, acting on `suggestedName` | not scheduled on the ladder; the README offers it as an exercise from rung 3 |
| The other fourteen rules, which need quiz, Marp and Mermaid parsers | quiz rules (V013, V014) at rung 8 |
| `quiz`, `notebook`, `whiteboard` in the contract | rung 8 |
| A browser validator application | rung 10 |
