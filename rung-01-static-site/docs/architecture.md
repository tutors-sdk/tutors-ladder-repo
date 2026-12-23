# Rung 1: architecture

Rung 1 is one Node program with one command. `tutors website`, run inside a course folder, reads
the folders and markdown an author already writes, builds an in-memory `Course`, and writes a
complete static website into `html/`. There is no server, account, database or build step: Node
runs the TypeScript directly. A reader can run it on the two fixture courses in `tests/fixtures/`
or on a course of their own, open `html/index.html`, and read every line of the program that made
it. This document is the map of that program: what talks to what, which arrows are allowed, and
why it is arranged this way. It is the first rung, so there is no "what changed" section; every
later rung's architecture document starts by comparing itself with the one below.

## System context

The whole rung is a command an author runs on their own machine. Students only meet its output, a
folder of HTML, in a browser. The pages themselves load their styling, icons and syntax
highlighting from public CDNs (`src/course/generator/site/templates/layouts/main.vto`), which is
the only network involved, and it is the browser that uses it, not the program.

```mermaid
C4Context
  title System context: rung 1
  Person(author, "Course author", "Writes a course as folders of markdown, PDFs and images")
  System(tutors, "tutors (rung 1)", "Node program: tutors website turns a course folder into a static site")
  Person(contributor, "Contributor", "Changes the program, runs pnpm check")
  Person(student, "Student", "Reads the generated site")
  System_Ext(browser, "Web browser", "Opens html/index.html")
  System_Ext(cdn, "Public CDNs", "Styles, fonts, icons and scripts")
  Rel(author, tutors, "Runs tutors website")
  Rel(contributor, tutors, "Edits and tests")
  Rel(student, browser, "Reads the course in")
  Rel(browser, cdn, "Loads from", "HTTPS")
  UpdateRelStyle(author, tutors, $offsetX="-40", $offsetY="-30")
  UpdateRelStyle(browser, cdn, $offsetX="-50", $offsetY="-45")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## Containers

There is one process and two folders. The CLI reads the course folder, writes `html/`, and exits.
`html/vento/` holds the templates the build rendered with, written there at the start of each
build from the copy bundled into the program.

```mermaid
C4Container
  title Containers: rung 1
  Person(author, "Course author")
  Person(student, "Student", "Reads html/ in a web browser")
  System_Boundary(rung1, "tutors (rung 1)") {
    Container(cli, "tutors CLI", "Node 24, TypeScript, no build", "src/apps/cli/main.ts: the website command")
    ContainerDb(site, "Generated site", "Static HTML in html/", "A page per composite and simple object, the walls, copied assets, html/vento/")
    ContainerDb(folder, "Course folder", "Markdown, YAML, PDF, images", "course.md, topic-*, properties.yaml")
  }
  Rel(author, cli, "Runs", "terminal")
  Rel(student, site, "Opens", "browser")
  Rel(cli, folder, "Reads", "node:fs")
  Rel(cli, site, "Writes", "node:fs")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## Components

Rung 1 introduces everything, so this is the whole program at module level. The generator has
two halves with one public face each: `authoring.ts` turns a folder into a `Course`, and `site.ts`
turns a `Course` into pages. `src/course/generator/index.ts` re-exports both, and the CLI imports
only that and `src/course/model/index.ts`. Left out of the diagram for legibility:
`site/template-writer.ts`, which `site.ts` calls first to write the bundled templates into
`html/vento/`, and the helpers (`file-utils.ts`, `lr-utils.ts`, `styles.ts`, `template-utils.ts`,
`marp-renderer.ts`) that the named modules call.

```mermaid
C4Component
  title Components: the program, module by module
  Container_Boundary(cliB, "apps/cli") {
    Component(main, "main.ts", "Entry point", "Parses the one command")
    Component(root, "tutors.ts", "Composition root", "buildWebsite")
  }
  Container_Boundary(authB, "course/generator: authoring") {
    Component(resource, "resource-builder.ts", "Folder walker", "buildTree types each folder by its name")
    Component(authoring, "authoring.ts", "Module face", "parseCourse, copyAssets")
    Component(builder, "course-builder.ts", "Lo builders", "buildCourse, one build function per kind")
  }
  Container_Boundary(siteB, "course/generator: site") {
    Component(site, "site.ts", "Module face", "generateStaticSite")
    Component(emitter, "course-emitter.ts", "Page writer", "emitStaticCourse")
    Component(engine, "template-engine.ts", "Vento", "publishTemplate and filters")
  }
  Container_Boundary(modelB, "course/model") {
    Component(types, "types/", "Vocabulary", "Lo, Course and the nineteen kinds")
    Component(tree, "services/lo-tree.ts", "Decorator", "decorateCourseTree")
    Component(md, "utils/markdown-utils.ts", "markdown-it", "convertLoToHtml, loadMath")
  }
  Rel(main, root, "buildWebsite")
  Rel(root, authoring, "parse, copy")
  UpdateRelStyle(root, authoring, $offsetX="-20", $offsetY="-25")
  Rel(root, site, "generateStaticSite")
  Rel(authoring, resource, "buildTree")
  Rel(authoring, builder, "buildCourse")
  Rel(site, emitter, "emits pages")
  Rel(emitter, engine, "publishTemplate")
  Rel(site, tree, "decorates")
  Rel(builder, types, "builds")
  Rel(tree, md, "renders markdown")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="2")
```

## The workspace and its rules

There are no workspace packages on this rung, so there are no `@tutors/...` names yet: one
`package.json` at the rung's root, and `pnpm-workspace.yaml` exists only because pnpm keeps its
settings there. The architecture lives in `.dependency-cruiser.cjs` as rules over paths, and
`pnpm check:layers` (`depcruise src`) enforces it. Solid arrows are the imports that exist;
crossed arrows are the ones a rule forbids.

```mermaid
flowchart TB
  subgraph apps["src/apps"]
    cli["cli<br/>main.ts · tutors.ts"]
  end
  subgraph course["src/course"]
    subgraph generator["generator"]
      authoring["authoring/ + authoring.ts"]
      site["site/ + site.ts"]
    end
    model["model"]
  end
  cli --> generator
  cli --> model
  authoring --> model
  site --> model
  site -. "generator-site-knows-no-authoring" .-x authoring
  model -. "course-model-imports-nothing" .-x generator
  model -. "course-model-imports-nothing" .-x cli
  generator -. "only-cli-composes" .-x cli
```

| Rule | In plain words | What it forbids |
|---|---|---|
| `course-model-imports-nothing` | The model is the base of the graph | anything in `src/course/model/` importing `src/apps/` or `src/course/generator/` |
| `generator-site-knows-no-authoring` | Rendering consumes a `Course`; it never reads the author's files | `src/course/generator/site/` importing `src/course/generator/authoring/` |
| `only-cli-composes` | The CLI is the composition root | anything outside `src/apps/cli/` importing it |
| `no-circular` | Cycles make layers meaningless | any import cycle |
| `no-orphans` (warning) | A module nothing imports is dead or miswired | an unimported module other than `main.ts` |

The rules match npm packages too, but only in-repo paths are named, so the model is free to use
markdown-it and KaTeX: "imports nothing" means nothing of ours. `tests/` is excluded from the
cruise, which is why the tests can reach into any module. To see a rule fire, import something
from `course/generator/authoring/` into a module under `course/generator/site/` and run
`pnpm check:layers`. Note the direction: the README's last exercise words it the other way round
(site code imported into `authoring/`), and no rule on this rung forbids that direction.

## How it works

### Building a site

`buildWebsite` in `src/apps/cli/tutors.ts` is the whole pipeline in about twenty lines. The order
matters: parse fully, render fully, and only then copy assets.

```mermaid
sequenceDiagram
  actor Author
  participant Main as main.ts
  participant Root as tutors.ts
  participant Auth as authoring.ts
  participant Model as course/model
  participant Site as site.ts
  participant FS as html/
  Author->>Main: tutors website
  Main->>Root: buildWebsite(cwd)
  Root->>Root: course.md exists?
  Root->>Model: loadMath()
  Root->>Auth: parseCourse(folder)
  Auth->>Auth: buildTree: type each folder by its name, prune unknown
  Auth->>Auth: buildCourse: one build function per kind
  Auth-->>Root: [Course, LearningResource]
  Root->>Site: generateStaticSite(course, html/)
  Site->>FS: writeVentoTemplates into html/vento/
  Site->>Model: decorateCourseTree(course)
  Site->>FS: emitStaticCourse: an index.html per page, then the walls
  Site-->>Root: true
  Root->>Auth: copyAssets(lr, html/)
  Auth->>FS: PDFs, images, archives
  Root-->>Main: 0
```

`parseCourse` returns two trees on purpose. The `Course` is what the pages are drawn from; the
`LearningResource` tree is the raw folder structure, and assets are copied from it because only it
still knows where each file sat on disk.

### When generation fails

Requirement 0001 (`tests/bdd/website.test.ts`) is the rung's one piece of judgement. A half-written
`html/` that looks finished is worse than none, because an author would publish it.

```mermaid
sequenceDiagram
  participant Root as tutors.ts
  participant Site as site.ts
  participant Err as stderr
  Root->>Site: generateStaticSite(course, html/)
  Site->>Site: a template or a page throws
  Site->>Err: Error generating static course: ...
  Site-->>Root: false
  Root->>Err: static generation failed, html/ is incomplete, assets not copied
  Note over Root: copyAssets is never called
  Root-->>Root: return 1
```

`generateStaticSite` catches and reports rather than throwing, so the composition root decides
what failure means. The test stands in for any one of the three calls through the `Generator`
interface that `buildWebsite` takes as its second argument.

### Drawing a page

`emitStaticCourse` in `src/course/generator/site/course-emitter.ts` walks the decorated tree and
picks a template by kind. Units and sides get no page of their own: their learning objects are
written beneath the unit's folder and the unit is drawn inside its topic.

```mermaid
sequenceDiagram
  participant Em as course-emitter.ts
  participant Eng as template-engine.ts
  participant V as Vento
  participant FS as html/
  Note over Em,FS: every publishTemplate runs one template and writes one file
  Em->>Eng: publishTemplate(folder, file, template, lo)
  Eng->>V: env.run(template + ".vto", lo)
  V-->>Eng: HTML
  Eng->>FS: write folder/file
  loop each topic under the course
    loop each child of the topic
      alt lab
        Em->>Eng: "Lab", once per step
      else note, panelnote, tutorial or talk
        Em->>Eng: "Note", "Tutorial" or "Talk"
      else unit or side
        Em->>Em: emit its children under unit-id/
      end
    end
    Em->>Eng: "Composite" for the topic
  end
  Em->>Eng: "Composite" for the course
  Em->>Eng: "Wall", one page per kind
```

Kinds with no branch here (`web`, `github`, `archive`, `podcast`, `panelvideo`, `paneltalk`) are
drawn as cards or panels on their parent's page rather than as pages of their own. `quiz`,
`notebook` and `whiteboard` are typed correctly and then have nothing to render them.

## Data

The model types the program builds. `src/course/model/types/learning-objects.ts` holds them; only
the fields this document refers to are shown, and every one exists. `LearningResource` is the
generator's own type (`src/course/generator/authoring/types.ts`): the folder tree before it
becomes a course.

```mermaid
classDiagram
  class LearningResource {
    courseRoot: string
    route: string
    id: string
    type: string
    files: string[]
    lrs: LearningResource[]
  }
  class Lo {
    type: string
    id: string
    title: string
    summary: string
    contentMd: string
    frontMatter: Properties
    contentHtml?: string
    route: string
    img: string
    imgFile: string
    icon?: IconType
    video: string
    videoids: VideoIdentifiers
    hide: boolean
    parentLo?: Lo
    breadCrumbs?: Lo[]
  }
  class Composite {
    toc: Lo[]
    los: Lo[]
    panels: Panels
    units: Units
  }
  class Course {
    courseId: string
    courseUrl: string
    topicIndex: Map~string, Topic~
    loIndex: Map~string, Lo~
    walls?: Lo[][]
    properties: Properties
    companions: IconNavBar
    wallBar: IconNavBar
  }
  class Topic
  class Unit
  class Side
  class Lab {
    los: LabStep[]
    pdf: string
    pdfFile: string
  }
  class LabStep {
    title: string
    shortTitle: string
    contentMd: string
    route: string
    id: string
  }
  class Talk {
    pdf: string
    pdfFile: string
  }
  class Note
  Lo <|-- Composite
  Composite <|-- Course
  Composite <|-- Topic
  Composite <|-- Unit
  Composite <|-- Side
  Lo <|-- Lab
  Lo <|-- Talk
  Lo <|-- Note
  Lab *-- LabStep
  Composite o-- Lo : los
  LearningResource o-- LearningResource : lrs
  LearningResource ..> Course : buildCourse
```

Two details are worth carrying up the ladder. `Course` carries indexes and walls that only exist
after `decorateCourseTree`; straight out of `parseCourse` they are empty. And the vocabulary in
`type-utils.ts` lists all nineteen kinds, including the three this rung cannot render, so the
model stays a true subset of the real one.

## Design decisions

### 1. A folder's kind is the first part of its name

- **Decision.** `getLoType` in `src/course/generator/authoring/resource-builder.ts` types a folder
  by matching its path against the kind list; a folder with no kind inherits its nearest typed
  ancestor's, and `book-` reads as `lab`.
- **Context.** Authors already name folders `topic-01-...` and `talk-...`. Tutors has never had a
  manifest.
- **Alternatives considered.** A registry or a `kind:` field in frontmatter. The README rejects
  both implicitly ("There is no registry and no config"); this is the published format, not a
  ladder choice.
- **Why.** The format is what authors already write, and changing it would break every course.
- **Consequences.** A misnamed folder silently disappears from the course (`pruneTree` drops
  `unknown`). Nothing on this rung tells the author.
- **Revisited in.** [Rung 2](../../rung-02-course-format/docs/architecture.md), whose validator (rule V002)
  reports exactly those folders, using the same kind list.

### 2. One package; the architecture is in path rules

- **Decision.** One `package.json`; the layers are `.dependency-cruiser.cjs` rules over paths.
- **Context.** The README: "Packaging and architecture are different decisions, and this rung
  keeps them apart." The real mono-repo also enforces its layers by path.
- **Alternatives considered.** A workspace package per folder from the start.
- **Why.** Three folders do not need three manifests to have a direction; a rule states the
  direction directly and fails loudly. Packages would add install and linking machinery before
  there is anything to gain from it.
- **Consequences.** Nothing stops an undeclared import across folders except the rules, and
  every module can deep-import any other within the allowed directions.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md), which turns each folder into a
  workspace package and keeps the path rules beside the manifests.

### 3. The CLI is the composition root, with a seam for tests

- **Decision.** `src/apps/cli/tutors.ts` is the only place the model and generator are wired
  together, and `buildWebsite` takes a `Generator` (`parseCourse`, `generateStaticSite`,
  `copyAssets`) defaulting to the real one.
- **Context.** Requirement 0001 must be proved by making generation fail on demand.
- **Alternatives considered.** Mocking modules in the tests, or letting the generator call
  itself end to end. (Inferred from the code: the comment on `Generator` gives the reason, not the
  alternatives.)
- **Why.** An interface of three functions is the smallest seam that lets a test stand in for any
  one step, and `only-cli-composes` keeps every other module ignorant of the wiring.
- **Consequences.** Choices that belong to the program rather than to a library, such as always
  loading KaTeX with `loadMath()`, sit in the root where they are visible.
- **Revisited in.** [Rung 2](../../rung-02-course-format/docs/architecture.md) adds two commands to the same
  root; [rung 3](../../rung-03-package-boundaries/docs/architecture.md) makes it the `@tutors/cli` package.

### 4. Reading folders and drawing pages are separate halves

- **Decision.** `course/generator` has `authoring/` (folder to `Course`) and `site/` (`Course` to
  HTML), and `generator-site-knows-no-authoring` forbids the second from importing the first.
- **Context.** `site.ts` describes itself as "the half of the program that knows about HTML"; it
  "cannot read a `.md` file".
- **Alternatives considered.** One generator, as the mono-repo's `tutors-lite` is. Rung 3's
  [the-workspace.md](../../rung-03-package-boundaries/docs/the-workspace.md) calls the authoring/reading seam "this
  ladder's invention": the real repository does not express it.
- **Why.** The `Course` model is the only thing both halves need to agree on. Keeping them apart
  means a second consumer of a `Course` (the JSON writer of rung 2, the reader of rung 4) can
  arrive without touching the folder parser.
- **Consequences.** Assets are copied by the authoring half after the site half has finished,
  which is why `parseCourse` hands back the `LearningResource` tree as well.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md): the two halves become
  `authoring/index.ts` and `site/index.ts` inside `@tutors/gen`, and its dependency-cruiser config
  no longer carries this rule; rung 4 restores it as `site-knows-no-authoring`.

### 5. A failed build leaves the assets uncopied

- **Decision.** `generateStaticSite` returns `false` instead of throwing; `buildWebsite` then
  writes a diagnostic, skips `copyAssets` and exits 1 (requirement 0001).
- **Context.** A partial `html/` with its PDFs and images in place looks finished.
- **Alternatives considered.** Writing into a temporary folder and renaming it on success. Not
  discussed in the rung's docs; this is an inference.
- **Why.** The cheapest way to make an incomplete build visibly incomplete.
- **Consequences.** Pages written before the failure stay in `html/`; only the assets are
  withheld.
- **Revisited in.** None up to rung 3: rungs 2 and 3 keep 0001 unchanged.

### 6. The course never leaves the process

- **Decision.** There is no `tutors.json`; the `Course` lives in memory between `parseCourse` and
  `generateStaticSite`.
- **Context.** Nothing else reads the format yet (README, "What is not here").
- **Alternatives considered.** Writing the course out as JSON, as the real `tutors build` does.
- **Why.** A published shape is a promise. Until something reads it, the rung would be promising
  to nobody.
- **Consequences.** The model's in-memory shape, including the fields decoration adds, is free to
  change.
- **Revisited in.** [Rung 2](../../rung-02-course-format/docs/architecture.md), where `tutors build` writes
  `tutors.json` and a schema makes the shape a contract.

### 7. Requirements are test titles, not a separate document

- **Decision.** Each of the six requirements is the title of a `describe` in
  `tests/bdd/website.test.ts`: an EARS sentence with one "shall", the system `tutors`, and a
  permanent number.
- **Context.** The real repository keeps its requirements in Gherkin, bound by `vitest-cucumber`.
- **Alternatives considered.** A `.feature` file now.
- **Why.** The README: a separate document nothing checks against the tests "would drift the week
  it was written".
- **Consequences.** `pnpm test:bdd` prints the requirements with their evidence underneath; ids
  0001 to 0006 keep their meaning on every later rung.
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md), which moves them into `.feature`
  files with a strict binding.

### 8. Node runs the TypeScript; there is no build

- **Decision.** `tsconfig.json` sets `erasableSyntaxOnly` and `noEmit`, imports name `.ts` files,
  and `main.ts` runs under Node 24 as it is. The Vento templates are bundled as strings in
  `vento-templates.ts` and written beside the output at build time.
- **Context.** The rung promises "no build step".
- **Alternatives considered.** Compiling with `tsc` or a bundler; reading templates from the
  source tree at run time.
- **Why.** Every file a reader opens is the file that runs. Bundling the templates means a build
  renders with the templates of the version that is running (the comment in `template-writer.ts`).
- **Consequences.** TypeScript features that need emitting (enums, parameter properties) are off
  the table. An edited `.vto` file has no effect until `vento-templates.ts` is regenerated, and
  this rung has no script that does it (see "For contributors").
- **Revisited in.** [Rung 3](../../rung-03-package-boundaries/docs/architecture.md) keeps this across workspace
  links; rung 4 brings Vite for the browser.

## For contributors

Start with the README's reading order: `resource-builder.ts` and `file-utils.ts`, then
`course-builder.ts`, then the templates and `course-emitter.ts`. The format is in
[the-format.md](the-format.md).

| Command | What it proves |
|---|---|
| `pnpm check:types` | `tsc --noEmit` across `src/`, `tests/` and `tools/`, with erasable syntax only |
| `pnpm check:layers` | the five dependency-cruiser rules above |
| `pnpm test` | Vitest: `tests/unit/` and the requirements in `tests/bdd/` |
| `pnpm check` | all three, in that order |
| `pnpm release:check` | `pnpm check`, then that the version, changelog, licence and privacy allow a release ([the-release.md](the-release.md)) |
| `pnpm release:pack` | writes the demo site as a reproducible zip, the release notes and `SHA256SUMS` into `release-artefacts/` |

Which test guards which boundary:

- `tests/bdd/website.test.ts` guards the composition root: 0001 (no assets after a failure), 0002
  (no `course.md`, no output) and 0003, plus the demo-course requirements 0004 to 0006 on
  pictures, nesting and copied assets.
- `tests/unit/folder-typing.test.ts` guards the folder-name rule; `pictures.test.ts` the three
  ways a card gets its picture; `parse-course.test.ts` the authoring half on its own.
- `tests/bdd/release.test.ts` guards a release: 0064 (`tutors --version` prints the root
  version), 0065 (every reason a release is refused) and 0066 (packing twice gives the same
  sums); `tests/unit/release.test.ts` the parts of `tools/release/`.
- `.dependency-cruiser.cjs` guards the direction between the folders. `tools/` is outside its
  cruise: the release scripts run the CLI as a process and import nothing from `src/`.

Mistakes the checks catch: importing `authoring/` code from `site/`, importing the generator or
the CLI from the model, a cycle, a TypeScript construct Node cannot strip, a card image that
names a folder instead of a file (0004), and a nested composite written to the wrong path (0005).

One mistake they do not catch: editing a template under `site/templates/` and expecting the site
to change. The build writes the strings in `vento-templates.ts`, whose header names a
`pnpm generate:vento-templates` script that this rung's `package.json` does not have, so the two
copies have to be kept in step by hand.

## Deliberately left out

| Not here | Arrives in |
|---|---|
| `tutors.json`, a schema, `tutors build` and `tutors validate` | [rung 2](../../rung-02-course-format/docs/architecture.md) |
| Workspace packages, Gherkin, dead-code and API-surface gates | [rung 3](../../rung-03-package-boundaries/docs/architecture.md) |
| A browser reader that loads a course | rung 4 |
| `quiz`, `notebook`, `whiteboard` rendering | rung 8 |
| A server, an account, a database | rung 7 |
| `import`, `rewire`, `create` and the other real applications | rung 10 |
