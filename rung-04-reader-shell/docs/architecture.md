# Rung 4: architecture

Rung 4 is the first rung with a browser in it. Beside the `tutors` command of rungs 1 to 3 sits
`@tutors/reader`, a SvelteKit application that fetches a course's `tutors.json` over HTTP and draws
the course home page with Tailwind, Skeleton and a handful of Tutors UI components lifted from the
mono-repo. You can run it with `pnpm dev` (which builds the minimal fixture course into the
reader's `static/` folder and serves it on port 5173), prove it with `pnpm check`, and watch a real
browser drive the shipped build with `pnpm test:e2e`. The cards on the home page deliberately lead
nowhere: navigation is rung 5's.

**What changed since rung 3** ([rung 3's architecture](../../rung-03-package-boundaries/docs/architecture.md)):

- A second application, `src/apps/reader` (`@tutors/reader`), client-rendered and built by Vite
  with the static adapter. It is the first thing on the ladder with a build step.
- A first `services/` package, `src/services/course` (`@tutors/course`), which fetches, caches and
  decorates `tutors.json` for the browser.
- Three `ui/` packages at their final paths, trimmed to what the home page needs:
  `@tutors/ui-primitives`, `@tutors/ui-navigators` and `@tutors/ui-components`. The look comes
  from stylesheets in `src/ui/themes/mono/`, which is a folder of CSS and not yet a package.
- `tools/build-reader-course.ts` runs `tutors build` on a fixture and copies the result where Vite
  serves it, so the reader reads exactly what the author side wrote.
- dependency-cruiser gains the browser rules (no generator, no Node builtin in browser code) and
  `site-knows-no-authoring`; `only-cli-composes` becomes `only-apps-compose`, because there are
  now two applications.
- Two new test tiers: a `component` Vitest project running in happy-dom, and Playwright end-to-end
  tests against the built reader. Rules 0014 to 0016 state the home page's requirements.
- The release kit of rungs 1 to 3, carried up: one version at the root, every package at `0.0.0`,
  and `release:check`, `release:pack` and `release:record`. `release:pack` now builds the reader
  once and ships that build with a manifest of every file, and the footer shows the version in the
  one element marked `data-tutors-build="version"` ([the-release.md](the-release.md)).

## System context

```mermaid
C4Context
  title Rung 4: system context
  Person(student, "Student", "Opens a course in a browser and reads its home page")
  Person(author, "Course author", "Writes the course folder and runs tutors build")
  System(tutors, "Tutors rung 4", "The tutors CLI, which writes tutors.json, and the reader, which draws it")
  Person(contributor, "Contributor", "Runs pnpm dev, pnpm check and pnpm test:e2e")
  System_Ext(host, "Course host", "Any HTTP host serving tutors.json and its assets with CORS; a bare course id means a Netlify site")
  System_Ext(iconify, "Iconify API", "Serves the icons the cards and pictures draw")
  Rel(student, tutors, "Reads a course in")
  Rel(author, tutors, "Builds a course with")
  Rel(contributor, tutors, "Changes and checks")
  Rel(tutors, host, "Fetches tutors.json and pictures")
  Rel(tutors, iconify, "Fetches icons")
  UpdateRelStyle(tutors, host, $offsetX="-200")
  UpdateRelStyle(tutors, iconify, $offsetX="40")
  UpdateRelStyle(contributor, tutors, $offsetY="-20")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

The reader and the CLI share no running process. What connects them is a published file: the
author's side writes `tutors.json`, a host serves it, and the reader fetches it. On this rung the
host is usually the reader's own Vite server, serving the fixture that `pnpm dev` copied into
`static/`; a `?course=` parameter can name any other host that allows the reader's origin. Icons
come from Iconify's public API the first time each one is drawn, which is the one network
dependency the mono-repo brings with its icon component.

## Containers

```mermaid
C4Container
  title Rung 4: containers
  Person(author, "Course author")
  Person(student, "Student")
  System_Boundary(rung, "Rung 4 workspace") {
    Container(cli, "tutors CLI", "Node 24, TypeScript", "website, build and validate: @tutors/cli composing @tutors/gen, @tutors/model and @tutors/rules")
    Container(reader, "Tutors reader", "SvelteKit 3, Svelte 5, Vite, Tailwind 4, Skeleton 5", "A single-page app: adapter-static with a 200.html fallback, ssr = false")
    Container(tool, "build-reader-course", "Node tool", "Builds a fixture and copies tutors.json and its assets into the reader's static/ folder")
    ContainerDb(json, "tutors.json and assets", "Files", "The published course: src/apps/reader/static/ in development, any CORS host otherwise")
  }
  Rel(author, cli, "tutors build")
  Rel(student, reader, "Opens / in a browser")
  Rel(cli, json, "Writes")
  Rel(tool, cli, "Calls buildJson()")
  Rel(tool, json, "Copies into static/")
  Rel(reader, json, "Fetches over HTTP")
  UpdateRelStyle(tool, cli, $offsetX="-90", $offsetY="-10")
  UpdateRelStyle(cli, json, $offsetX="40", $offsetY="-60")
  UpdateRelStyle(reader, json, $offsetX="10", $offsetY="10")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

There are two runnable things and one file between them. The CLI is unchanged from rung 3 in what
it does; the reader is new. Note what the reader is not: it is not a server. `+layout.ts` sets
`ssr = false` and `prerender = false`, and `vite.config.ts` gives the static adapter a
`200.html` fallback, so any path the host does not recognise gets the application shell and the
browser works out the rest. `pnpm build:reader` writes the site to `src/apps/reader/build/`,
which is why rung 4 is also the first rung where not everything under `src/` is source.

## Components

```mermaid
C4Component
  title Rung 4: the reader and the packages it draws with
  Container_Boundary(app, "@tutors/reader") {
    Component(root, "routes/+page.ts", "SvelteKit load", "Redirects / to /course/demo-course?course=%2Ftutors.json")
    Component(load, "course/[courseid]/+page.ts", "SvelteKit load", "Turns ?course= or the id into a course and returns it")
    Component(layout, "(course-reader)/+layout.svelte", "Svelte", "Reads the course from page.data and wraps the page in the shell")
  }
  Container_Boundary(ui, "ui packages") {
    Component(shell, "TutorsShell, MainNavigator", "@tutors/ui-navigators", "Header, landmarks and the footer with the version; the course title and picture")
    Component(composite, "Composite, UnitPanel, Card", "@tutors/ui-components", "The home page: course intro, card decks and unit panels")
    Component(prims, "Icon, Image", "@tutors/ui-primitives", "Iconify icons and learning-object pictures")
  }
  Container_Boundary(svc, "@tutors/course and @tutors/model") {
    Component(service, "courseService", "@tutors/course", "getOrLoadCourse, readCourse; caches courses by id; determineCourseUrl turns an id, host or URL into an address")
    Component(assets, "course.ts", "@tutors/course", "assetUrl, setCourseAssetBase, childrenOf")
    Component(model, "decorateCourseTree", "@tutors/model", "Fills {{COURSEURL}}, links parents, builds loIndex and topicIndex")
  }
  Rel(root, load, "Redirects to")
  Rel(load, service, "readCourse(id, fetch)")
  Rel(layout, shell, "Renders")
  Rel(load, composite, "Its page renders")
  Rel(composite, prims, "Draws pictures with")
  Rel(service, model, "Decorates with")
  Rel(composite, assets, "childrenOf")
  UpdateRelStyle(load, service, $offsetX="10", $offsetY="440")
  UpdateRelStyle(composite, prims, $offsetX="-150", $offsetY="10")
  UpdateRelStyle(load, composite, $offsetX="20", $offsetY="-60")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

The reader owns very little. SvelteKit parses the URL and runs the route's `load`; the course
service fetches, caches and decorates; the components are handed a finished `Course` and draw it.
This is the split the mono-repo uses, and it keeps the part only the framework can run (the
`load` functions) small, while `Composite.svelte` can be mounted on its own in a component test.

`CourseService` is a trimmed copy of the mono-repo's: two methods, `getOrLoadCourse` and
`readCourse`, and a `courses` map as its cache. `decorateCourseTree` comes from `@tutors/model`
on this rung; it fills the `{{COURSEURL}}` hole in every route and picture, links each learning
object to its parent and builds `loIndex` and `topicIndex`.

## The workspace and its rules

```mermaid
flowchart TB
  subgraph apps["src/apps"]
    cli["@tutors/cli"]
    reader["@tutors/reader"]
  end
  subgraph ui["src/ui"]
    components["@tutors/ui-components"]
    navigators["@tutors/ui-navigators"]
    primitives["@tutors/ui-primitives"]
    themes[/"themes/mono (CSS, not a package)"/]
  end
  subgraph services["src/services"]
    course["@tutors/course"]
  end
  subgraph coursearea["src/course"]
    gen["@tutors/gen"]
    rules["@tutors/rules"]
    model["@tutors/model"]
    types["@tutors/types"]
  end
  tools["tools/"]
  cli --> gen & rules
  reader --> components & navigators & course
  reader -. "imports CSS" .-> themes
  components --> primitives & course
  navigators --> course
  course --> model & types
  gen --> model & types
  model --> types
  rules --> types
  tools --> cli
  reader -. "forbidden: browser-packages-do-not-import-generator" .-x gen
  course -. "forbidden: browser-packages-use-no-node-builtin" .-x node["node: builtins"]
```

Each arrow is a dependency declared in a `package.json`. Five are left out to keep the drawing
readable: the CLI, the reader and the three UI packages each also depend on `@tutors/model`, for
the `Course` and `Lo` types. `tests/architecture/packages.test.ts` fails if a declared dependency is
unused or a used one undeclared, so the manifests are the graph.
The rules in `.dependency-cruiser.cjs`, run by `pnpm check:layers`:

| Rule | Forbids |
|---|---|
| `course-types-import-nothing` | `course/types` importing anything outside itself: the contract is the floor |
| `course-does-not-import-apps-or-ui` | anything under `course/` importing `apps/`, `services/` or `ui/` |
| `rules-knows-no-generator` | the validator importing the generator: it reads folders the generator discards |
| `site-knows-no-authoring` | `generator/site/` importing `generator/authoring/`: rendering takes a `Course`, never a folder |
| `only-apps-compose` | anything outside `src/apps/` importing an app |
| `browser-packages-do-not-import-generator` | the reader, `services/course` or the three UI packages importing `course/generator/` |
| `browser-packages-use-no-node-builtin` | the same packages importing a `node:` builtin; the reader's `vite.config.ts`, which runs in Node at build time and never ships, is the one file exempt |
| `tools-are-not-imported` | product code under `src/` importing `tools/` |
| `no-circular` | any import cycle |
| `no-orphans` (warning) | a module nothing imports, other than entry points, routes and tools |

The browser rules are stated twice on purpose. `tests/architecture/packages.test.ts` checks from the
package side that none of `@tutors/types`, `@tutors/model`, `@tutors/course`, the UI packages or
the reader contains a `node:` import, that the reader depends on exactly `@tutors/course`,
`@tutors/model`, `@tutors/ui-components` and `@tutors/ui-navigators`, and that `@tutors/gen` and
`@tutors/rules` really do use the file system. A boundary is only a boundary if both sides of it
are stated.

One gap is worth knowing about. On this rung dependency-cruiser does not follow package `exports`
maps, so an import such as `@tutors/ui-primitives/components/Icon.svelte` is left unresolved and a
path rule about it cannot fire. The package test above is what actually guards those subpath
imports here; rung 5 fixes the resolver (see the design decisions).

## How it works

### Building a course for the reader

```mermaid
sequenceDiagram
  autonumber
  actor C as Contributor
  participant P as pnpm dev
  participant T as tools/build-reader-course.ts
  participant CLI as @tutors/cli buildJson
  participant G as @tutors/gen parseCourse
  participant S as reader static/
  participant V as Vite dev server
  C->>P: pnpm dev
  P->>T: generate:reader-course (minimal-course)
  T->>T: copy tests/fixtures/minimal-course to a temp folder
  T->>CLI: buildJson(dir)
  CLI->>G: parseCourse(dir)
  G-->>CLI: Course
  CLI-->>T: writes json/tutors.json and assets, exit 0
  T->>S: replace static/ with json/
  P->>V: pnpm --filter @tutors/reader dev
  V-->>C: serving on :5173, tutors.json at /tutors.json
```

This is the seam between authoring and reading at its most literal: one side writes a file and the
other reads it. A real deployment replaces the tool with a published URL and changes nothing in the
reader. `pnpm build:reader` runs the same tool before `vite build`, which is how the Playwright
suite tests the build that ships rather than the dev server.

### Opening the course home page

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant K as SvelteKit router
  participant R as routes/+page.ts
  participant L as course/[courseid]/+page.ts
  participant CS as courseService
  participant H as Course host
  participant M as @tutors/model
  participant UI as TutorsShell and Composite
  S->>K: GET /
  K->>R: load()
  R-->>K: redirect 307 /course/demo-course?course=%2Ftutors.json
  K->>L: load({ params, url, fetch })
  L->>L: courseId = new URL(?course, url).href
  L->>CS: readCourse(courseId, fetch)
  CS->>CS: determineCourseUrl, check the courses cache
  CS->>H: fetch tutors.json
  alt 404 or another failure
    H-->>CS: 404
    CS-->>L: throws "Course not found (404 Not Found)"
  else found
    H-->>CS: 200 tutors.json
    CS->>M: decorateCourseTree(course, courseId, courseUrl)
    CS-->>L: Course
    L-->>K: { course, lo: course }
    K->>UI: layout reads page.data.course, page renders Composite
    UI-->>S: header, course intro, cards and unit panels
  end
```

Rule 0014 checks that the document is fetched once and the home page offers the right cards;
Rule 0015 that a missing document rejects the load and draws no course. Because the service caches
by course id, a second visit to the same course is not a second fetch. The course id in the path
(`demo-course`) is a placeholder on this rung: when `?course=` is present, as it always is after the
redirect, the load uses that instead.

### A card's picture finds its way home

```mermaid
sequenceDiagram
  autonumber
  participant J as tutors.json
  participant M as decorateCourseTree
  participant C as Card and Image
  participant B as Browser
  J->>M: "img": "https://{{COURSEURL}}/topic-01/topic.png"
  M->>M: injectCourseUrl replaces {{COURSEURL}} with courseUrl
  M-->>C: lo.img on the course's own host
  C->>B: img element with src = lo.img
  B->>B: loads from the course host, not the reader's
```

The authoring side cannot know where a course will be published, so it writes the host as a hole.
Every consumer must fill it; the static generator writes relative paths instead, and the reader
fills the hole with the address it fetched the course from. Rule 0016 checks the result in
happy-dom; only the browser test can check that the picture really loaded (`naturalWidth > 0`),
because `https:///topic-01/…` is perfectly good markup that loads nothing.

One gap remains on this rung. The hole is filled with the host alone, and the scheme in front of it
is always `https://`, so a course served over plain http (the reader's own Vite server, in
development and in the browser tests) gets picture URLs such as `https://localhost:4173/course.png`,
which fail. `Image` then falls back to the type icon and leaves no `<img>` behind, so the browser
test's check that every picture in the deck loaded passes with nothing to check. Rung 5's course
service keeps the protocol the course was fetched with and, for an http course, rewrites each
picture's `https://` to match (`localizePath` in its `lo-tree.ts`).

## Data

```mermaid
classDiagram
  class Lo {
    type: string
    id: string
    title: string
    summary: string
    route: string
    img: string
    icon?: IconType
    hide: boolean
    parentLo?: Lo
    parentCourse?: Course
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
    loIndex: Map~string, Lo~
    topicIndex: Map~string, Topic~
    properties: Properties
    companions: IconNavBar
    wallBar: IconNavBar
  }
  class Topic
  class Unit
  class Side
  class Units {
    units: Unit[]
    sides: Side[]
    standardLos: Lo[]
  }
  class CourseService {
    <<interface>>
    courses: Map~string, Course~
    getOrLoadCourse(courseId, fetch) Course
    readCourse(courseId, fetch) Course
  }
  class CourseAddress {
    courseId: string
    courseUrl: string
    protocol: "http:" | "https:"
  }
  Lo <|-- Composite
  Composite <|-- Course
  Composite <|-- Topic
  Composite <|-- Unit
  Composite <|-- Side
  Composite --> Units
  CourseService --> Course : caches
  CourseService ..> CourseAddress : determineCourseUrl
```

The types are `@tutors/model`'s (`src/course/model/types/learning-objects.ts`), shown with only the
fields the home page reads; `Course` has many more, mostly flags read from `properties.yaml`.
`CourseService` and `CourseAddress` are `@tutors/course`'s. The serialised shape the reader fetches
is `TutorsJsonCourse` in `@tutors/types`; the service casts it to `Course` and decorates it in
place, which is where `courseId`, `courseUrl`, the parent links and the two indexes come from.

## Design decisions

### 1. The reader is a client-rendered single-page app

- **Decision:** `ssr = false` and `prerender = false` in the root `+layout.ts`; the static adapter
  with a `200.html` fallback in `vite.config.ts`.
- **Context:** a course is not known at build time. It arrives at runtime as `tutors.json`, from
  whichever host the reader is pointed at.
- **Alternatives considered:** server rendering, which needs a server and a fetch on it for every
  request; prerendering each course into the build, which is what the static generator already
  does.
- **Why:** nothing about the course can be rendered before the browser has fetched it, so there
  is nothing for a server to do. The comments in `+layout.ts` and `vite.config.ts` give this
  reason.
- **Consequences:** the reader deploys as static files to any host. Every page's data is fetched by
  the browser, so a course host must allow the reader's origin (CORS).
- **Revisited in:** [rung 7](../../rung-07-auth-and-data/docs/architecture.md), where the reader gains a server
  (SvelteKit's Node adapter) for sign-in and locks, while course pages are still drawn in the
  browser.

### 2. The format is the only thing the two readers share

- **Decision:** the reader depends on `@tutors/model` (and through it `@tutors/types`) and on
  nothing from the generator. It reads a published `tutors.json` over HTTP, even in development,
  where `tools/build-reader-course.ts` builds a fixture and copies it into `static/`.
- **Context:** rungs 2 and 3 claimed that the format is the product and the static site is only its
  first consumer. A second consumer is what tests the claim.
- **Alternatives considered:** importing `parseCourse` into the reader and building in the
  browser; sharing templates or layout with the static site.
- **Why:** a reader that reads the file can read any published course; one that builds from
  folders can read only the courses on its own disk, and would pull `node:fs` into a browser.
- **Consequences:** building the second reader found disagreements the first could not see:
  `lo.route` is not unique (measured in `tests/unit/route-measurement.test.ts`: 12 pages and 10
  distinct routes in the minimal course, 25 and 19 in the demo course), and the `{{COURSEURL}}`
  hole has to be filled by each consumer differently.
- **Revisited in:** not reversed by a later rung; [rung 5](../../rung-05-routes/docs/architecture.md) designs
  its lookup around the non-unique routes.

### 3. Course loading is a service, not part of the app

- **Decision:** fetching, caching and decorating live in `@tutors/course` under `src/services/course`,
  a trimmed copy of the mono-repo's `CourseService`. The route's `load` calls it and the components
  receive a finished `Course`.
- **Context:** the mono-repo's reader works this way, and later rungs need the same loading from
  more than one route.
- **Alternatives considered:** a `fetch` in the page component, which is what the earlier version of
  this rung did (its `the-browser.md` still describes a module-level `$state` with no cache).
- **Why:** keeping framework work in the route and course work in a service means the components can
  be tested by mounting them with a course, and the service by calling it with a stub `fetch`.
- **Consequences:** a services area exists from the first browser rung, and the browser rules can
  name it. The service is the only place that knows how a course id becomes a URL.
- **Revisited in:** [rung 5](../../rung-05-routes/docs/architecture.md), where the service gains
  `readTopic`, `readLab`, `readLo` and `readWall`, its own `decorateCourseTree` and an id that is the
  course's address.

### 4. UI packages at their final paths, trimmed to one page

- **Decision:** `ui/primitives`, `ui/navigation` and `ui/components` are created now, holding only
  `Icon` and `Image`, `TutorsShell` and `MainNavigator`, and `Composite`, `UnitPanel` and `Card`.
  The mono-repo's stylesheets are copied into `ui/themes/mono/` as plain CSS.
- **Context:** the ladder's rule is that a package appears at its rung-10 path or not at all, and
  that code is lifted and trimmed rather than rewritten.
- **Alternatives considered:** one reader-local component folder, moved into packages later.
- **Why:** a learner meets the same map on every rung, and the boundaries between the UI layers can
  be drawn as soon as there is code on both sides of them.
- **Consequences:** `TutorsShell` here is a lite version (its own comment says nothing in it
  survives rung 5's lift unchanged). The components sit under `learning-objects/layout` and
  `learning-objects/structure`, which is not yet the mono-repo's naming. `themes/mono` is not a
  package, so no rule can be written about it.
- **Revisited in:** [rung 5](../../rung-05-routes/docs/architecture.md) flattens the components into
  `content/`, `layout/` and `structure/` and lifts the real shell;
  [rung 6](../../rung-06-reader-features/docs/architecture.md) makes the themes a package, `@tutors/themes`.

### 5. Tailwind and Skeleton are wired the way the mono-repo wires them, but directly

- **Decision:** `app.css` imports Tailwind 4 with the typography and forms plugins, Skeleton 5 and
  three of its themes, and the `ui/themes/mono` stylesheets, with an `@source` line for each UI
  package. `vite.config.ts` adds the Tailwind and SvelteKit plugins itself.
- **Context:** the mono-repo reaches the same configuration through `@tutors/app-config`'s
  `createViteConfig`, which is mostly environment and secret handling for server apps.
- **Alternatives considered:** lifting `@tutors/app-config` now; styling with plain CSS until a
  later rung.
- **Why:** the reader should look like the real one from its first page, and the pipeline is only
  provable when there is a page. The config package would bring machinery nothing here uses
  (the reasoning is in the comment at the top of `vite.config.ts`).
- **Consequences:** a utility class used only inside a UI package is emitted only if `app.css` has
  an `@source` line for that package. Only a browser can see a missing one, which is why
  `tests/e2e/home.spec.ts` checks computed styles, not class names.
- **Revisited in:** [rung 7](../../rung-07-auth-and-data/docs/architecture.md), whose reader builds its Vite
  configuration with `createViteConfig` from `@tutors/app-config`.

### 6. The browser boundary is a rule and a test, not a hope

- **Decision:** two dependency-cruiser rules keep browser packages away from `course/generator/` and
  from `node:` builtins, and the architecture test checks the same claim from the package side,
  including that `@tutors/gen` and `@tutors/rules` do use the file system.
- **Context:** `node:fs` does not exist in a browser. Without a rule the failure arrives as a
  bundler error about `fs` at the end of an import chain, or a blank page.
- **Alternatives considered:** relying on Vite to fail the build.
- **Why:** a rule names the import at fault when it is written. The rule is cheap only because
  `course/types` and `course/model` were kept free of Node imports from rung 1.
- **Consequences:** the list of browser packages is written out in both the rule and the test, and
  grows with each rung that adds one.
- **Revisited in:** extended (not reversed) in rungs 5 and 6 as `platform/runes`, `platform/i18n`,
  `ui/themes` and `ui/accessibility` join the list.

### 7. The cards go nowhere, on purpose

- **Decision:** a card is an `<article>`, not a link. `tests/component/home.test.ts` asserts that the
  home page "keeps cards non-navigable on the home-only rung".
- **Context:** the browser arrives in three rungs (4, 5, 6) so that each can be read in one sitting.
- **Alternatives considered:** linking each card to a placeholder page, or to the static site.
- **Why:** a link to a page that does not exist is worse than no link, and the work that makes links
  real (typed routes, a lookup that survives non-unique routes, three component layers) is a rung of
  its own.
- **Consequences:** the course is named by `?course=` in the query string, which is enough for one
  page but would be lost by any link.
- **Revisited in:** [rung 5](../../rung-05-routes/docs/architecture.md), where every card navigates and the
  course id becomes part of every URL.

## For contributors

Start at `src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.ts` and follow the call
into `src/services/course/src/course/services/course.svelte.ts`; then read
`src/ui/components/src/learning-objects/structure/Composite.svelte`, which draws everything the
student sees below the header.

The commands that prove a change:

```bash
pnpm check        # svelte-check and tsc, dependency-cruiser, knip, then every Vitest project
pnpm test:e2e     # builds the reader, serves it on :4173 and drives Chromium (not part of pnpm check)
pnpm release:check  # pnpm check, then whether the version, changelog, licence and bump allow a release
pnpm release:pack   # the demo site, the schema and the built reader with its manifest, into release-artefacts/
```

Which check guards what:

| Check | Guards |
|---|---|
| `tests/architecture/packages.test.ts` | every package found; imports only through declared `exports`; dependencies declared and used; `reports/api-surface.md` current; browser packages free of `node:` |
| `.dependency-cruiser.cjs` (`pnpm check:layers`) | the import directions in the table above |
| `knip` (`pnpm check:deadcode`) | a file or dependency nothing uses |
| `tests/bdd/features/home.feature` | Rules 0014 to 0016, the home page's requirements, run in the `component` project |
| `tests/component/home.test.ts` | the home page's markup, that cards are not links, and asset URLs |
| `tests/e2e/home.spec.ts` | the built reader: cards drawn, pictures really loaded, Skeleton's styles really applied |
| `tests/component/tutors-version.test.ts` | the footer shows the version once, inside `data-tutors-build="version"` |
| `tests/bdd/features/developer/release.feature` | Rules 0064 to 0070: a release, the one version, the reader built once with its manifest, and the version in one place; `tests/unit/release*.test.ts` the parts of `tools/release/` |

Mistakes the checks catch: importing `@tutors/gen` (or `node:path`) into a component; reaching into a
package past its `exports` (`@tutors/course/src/...`); adding a package import without declaring it,
or declaring one you no longer use; adding a public export without regenerating
`reports/api-surface.md` (`pnpm generate:api-surface`); writing utility classes in a UI package
whose folder `app.css` does not `@source`, which only `pnpm test:e2e` will see.

Two traps from the tests themselves: vitest-cucumber runs each Gherkin step as its own test, so the
BDD steps clean up after each scenario, not each test; and a test that waits for "not loading"
passes before the fetch has started, so wait for the course or the error instead.

## Deliberately left out

- **Navigation.** No route but the home page; cards are not links. Rung 5 brings a typed route per
  kind of page, the id-chain lookup and breadcrumbs.
- **Shared page state.** The layout reads the course from `page.data`. Rung 5 brings
  `platform/runes` (`currentCourse`, `currentLo`).
- **A sanitiser.** The home page draws no course HTML, so there is no `{@html}` to protect. Rung 5
  lifts `sanitize` (DOMPurify) with `Note` and `Lab`, the first components that need it.
- **Themes, preferences and languages.** One Skeleton theme (`data-theme="cerberus"` in `app.html`)
  and English labels. Rung 6 brings the theme service, persisted preferences and `platform/i18n`.
- **The course tree, calendar and search.** Rung 6.
- **An account, a server and a database.** Rung 7.
- **Quizzes, notebooks, whiteboards and anything live.** Rung 8.
