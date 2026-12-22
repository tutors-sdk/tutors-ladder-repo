# Rung 5: architecture

Rung 5 makes every card a link. The reader gains a typed SvelteKit route for each kind of page a card
can lead to (course, topic, lab, note, tutorial, talk, panel talk, video and wall), finds the
learning object for a URL by looking the whole path up in the course, as the mono-repo's reader
does, and draws it with the mono-repo's three layers of components. The course a reader chooses
is part of every URL, so following a link, reloading or sharing a page cannot lose it. Run
`pnpm dev` and follow the cards from the minimal course's home page; open
`/?course=/demo-course/tutors.json` for the demo course; `pnpm check` and `pnpm test:e2e` prove it.

**What changed since rung 4** ([rung 4's architecture](../../rung-04-reader-shell/docs/architecture.md)):

- Nine route folders under `src/apps/reader/src/routes/(course-reader)/`, each with a `+page.ts`
  that asks the course service for its object, plus a front door (`routes/+page.ts`) that turns
  `?course=` into a course id and redirects, a client hook for missing courses and an error page.
- `@tutors/course` grows from two methods to the mono-repo's set: `readCourse`, `readTopic`,
  `readLab`, `readLo` and `readWall`, a `LiveLab` for a lab's steps, its own `decorateCourseTree`
  and `determineCourseUrl` (the course id is now the course's address), and a `markdown/` module
  with Shiki, Marp and Mermaid.
- The first `platform/` package, `@tutors/runes`: the current course, learning object and lab step,
  shared by every component without threading props.
- The UI packages are re-lifted at the mono-repo's names. Components move from
  `learning-objects/` to `content/`, `layout/` and `structure/`; navigation gains
  `SecondaryNavigator`, `Breadcrumbs` and the footer; primitives gain `ErrorPage`, `TutorsIcon` and
  `sanitize` (DOMPurify).
- Four new dependency-cruiser rules give the layers a direction, and the cruiser now resolves
  package `exports`, so rules about subpath imports can fire at last.
- Rules 0017 to 0021 (`navigation.feature`): route coverage, units, the static generator compared,
  `?course=` kept, and script stripped. Eight new Playwright tests, eleven in all.
- The release kit of rungs 1 to 4, carried up: one version at the root, every package at `0.0.0`,
  the reader built once and shipped with a manifest, and the version shown in the footer's one
  marked element. The reader's routes join the contract `release:check` compares, and
  `pnpm release:verify` runs the browser tests against the shipped archive, served by
  `tools/release/serve.ts` ([the-release.md](the-release.md)). A twelfth Playwright test looks
  for the version on the page.

## System context

```mermaid
C4Context
  title Rung 5: system context
  Person(student, "Student", "Follows cards from the course home to topics, labs, talks and videos")
  Person(author, "Course author", "Writes the course folder and runs tutors build")
  System(tutors, "Tutors rung 5", "The tutors CLI and the reader, now with a page for every kind of card")
  Person(contributor, "Contributor", "Runs pnpm dev, pnpm check and pnpm test:e2e")
  System_Ext(host, "Course host", "Serves tutors.json, PDFs and pictures with CORS")
  System_Ext(media, "Video hosts and Iconify", "YouTube, Vimeo, HEAnet and Panopto embeds; Iconify's icon API")
  Rel(student, tutors, "Reads a course in")
  Rel(author, tutors, "Builds a course with")
  Rel(contributor, tutors, "Changes and checks")
  Rel(tutors, host, "Fetches the course and its files")
  Rel(tutors, media, "Embeds videos, fetches icons")
  UpdateRelStyle(tutors, host, $offsetX="-200")
  UpdateRelStyle(tutors, media, $offsetX="40")
  UpdateRelStyle(contributor, tutors, $offsetY="-20")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

The people and systems are rung 4's, with one more kind of outside system. A video page embeds
a player from the video's host, and the sanitiser lets an `iframe` through only for the hosts on
its allow-list (`ALLOWED_IFRAME_HOSTS` in `sanitize.ts`, plus Panopto's domains). Talks are drawn
in the browser, with pdf.js for a PDF and Marp for slides written in markdown, so the course host
serves the PDF and nothing renders it on a server.

## Containers

```mermaid
C4Container
  title Rung 5: containers
  Person(author, "Course author")
  Person(student, "Student")
  System_Boundary(rung, "Rung 5 workspace") {
    Container(cli, "tutors CLI", "Node 24, TypeScript", "website, build and validate")
    Container(reader, "Tutors reader", "SvelteKit 3, Svelte 5, Vite, Tailwind 4, Skeleton 5", "A single-page app with a typed route per kind of page; pdf.js, Marp, Mermaid and Shiki run in the browser")
    Container(tool, "build-reader-course", "Node tool", "Builds every fixture; the chosen one at the root of static/, each one also below its own name")
    ContainerDb(json, "tutors.json and assets", "Files", "static/ (minimal course), static/demo-course/, and pdf.worker.min.mjs")
  }
  Rel(author, cli, "tutors build")
  Rel(student, reader, "Opens and follows links")
  Rel(cli, json, "Writes")
  Rel(tool, cli, "Calls buildJson()")
  Rel(tool, json, "Copies into static/")
  Rel(reader, json, "Fetches over HTTP")
  UpdateRelStyle(tool, cli, $offsetX="-90", $offsetY="-10")
  UpdateRelStyle(cli, json, $offsetX="40", $offsetY="-60")
  UpdateRelStyle(reader, json, $offsetX="10", $offsetY="10")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

The shape is rung 4's: a client-rendered reader, a published file and the CLI that writes it. Two
details changed. `tools/build-reader-course.ts` now builds every fixture and copies each one below
its own name as well, so the demo course is served at `/demo-course/` beside the reader and every
browser test exercises a course published below a path. It also copies pdf.js's worker into
`static/`, because pdf.js runs its parser in a web worker that must be served from the reader's
origin.

## Components

```mermaid
C4Component
  title Rung 5: how a URL becomes a page
  Container_Boundary(app, "@tutors/reader routes") {
    Component(door, "routes/+page.ts", "SvelteKit load", "Resolves ?course=, loads the course, redirects to course.route")
    Component(loads, "(course-reader)/<kind>/[courseid]/[...loid]/+page.ts", "SvelteKit loads", "Hand url.pathname to the course service")
  }
  Container_Boundary(svc, "@tutors/course") {
    Component(tree, "lo-tree.ts", "TypeScript", "determineCourseUrl (id is the address, / as %2F) and decorateCourseTree (loIndex, topicIndex, walls)")
    Component(service, "courseService", "course/services/course.svelte.ts", "readCourse, readTopic, readLab, readLo, readWall; caches courses, labs and notes")
    Component(md, "markdown/", "Shiki, Marp, Mermaid", "markdownService converts notes and labs; code styles; slides")
    Component(lab, "LiveLab", "TypeScript", "A lab's steps, current step, previous and next")
  }
  Container_Boundary(state, "@tutors/runes") {
    Component(runes, "index.svelte.ts", "Svelte 5 runes", "currentCourse, currentLo, currentLabStepIndex, courseProtocol")
  }
  Rel(door, service, "getOrLoadCourse")
  Rel(loads, service, "read*(courseid, pathname, fetch)")
  Rel(service, tree, "Addresses and decorates with")
  Rel(service, lab, "Creates")
  Rel(service, md, "Converts with")
  Rel(service, runes, "Sets")
  UpdateRelStyle(loads, service, $offsetX="10", $offsetY="-20")
  UpdateRelStyle(service, tree, $offsetX="-60", $offsetY="-25")
  UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```

The part this rung changes most is the course service, because it is where a URL is turned back
into a learning object. Every route's `load` is a few lines: it calls one `read*` method with the
route's `courseid` parameter and `url.pathname`, and returns what comes back. The service loads the
course (once; it is cached by id), looks the path up, converts the object's markdown if this is the
first visit, and writes the result into `@tutors/runes` so that the shell, the breadcrumbs and the
lab pager, which are nowhere near the route, can read it. A course that is not there is the one
case a route does not handle itself: `hooks.client.ts` registers handlers with the service that
turn a 404, or an unreachable host, into SvelteKit's 404 page.

Two things here are easy to miss. The service has its own `decorateCourseTree` in
`course/services/lo-tree.ts`, lifted from the mono-repo's `services/course`; `@tutors/model`'s
function of the same name is still used by the static generator. And the components the routes
draw (`Composite`, `Context`, `Lab`, `Note`, `TalkClient`, `Video`, `Wall`) are not shown here: they
are the subject of the next diagram, as packages.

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
  subgraph platform["src/platform"]
    runes["@tutors/runes"]
  end
  subgraph coursearea["src/course"]
    gen["@tutors/gen"]
    rules["@tutors/rules"]
    model["@tutors/model"]
    types["@tutors/types"]
  end
  cli --> gen & rules
  reader --> components & navigators & primitives
  reader -. "imports CSS" .-> themes
  components --> navigators --> primitives
  components --> course
  navigators --> course
  course --> runes
  course --> types
  runes --> model
  gen --> model --> types
  rules --> types
  primitives -. "forbidden" .-x navigators
  navigators -. "forbidden" .-x components
  course -. "forbidden" .-x ui
  runes -. "forbidden" .-x course
```

Each arrow is a dependency declared in a `package.json`. To keep the drawing readable it leaves out
the shortcuts: the reader also depends directly on `@tutors/course`, `@tutors/runes` and
`@tutors/model`; the components on primitives, runes and model; navigation on runes and model;
primitives and the course service on model. `tests/architecture/packages.test.ts` fails if a
manifest and the imports disagree, so the manifests are the graph. The dotted crosses are the four
directions this rung forbids. The rules in `.dependency-cruiser.cjs`:

| Rule | Forbids | New on this rung |
|---|---|---|
| `course-types-import-nothing` | `course/types` importing anything outside itself | |
| `course-does-not-import-apps-or-ui` | `course/` importing `apps/`, `services/` or `ui/` | |
| `rules-knows-no-generator` | the validator importing the generator | |
| `site-knows-no-authoring` | static rendering importing folder parsing | |
| `platform-imports-no-services-ui-or-apps` | `platform/` importing `services/`, `ui/` or `apps/`: shared state is the bottom of the browser stack | yes |
| `services-import-no-ui` | `services/` importing `ui/` or `apps/`: services load and convert, the UI draws | yes |
| `primitives-import-no-navigation-or-components` | primitives importing the two layers above them | yes |
| `navigation-imports-no-components` | navigation importing components | yes |
| `only-apps-compose` | anything but `src/apps/` and `tools/` importing an app (tools drive the CLI) | widened |
| `browser-packages-do-not-import-generator` | the reader, `platform/runes`, `services/course` or the UI packages importing `course/generator/` | widened |
| `browser-packages-use-no-node-builtin` | the same packages importing a `node:` builtin | widened |
| `tools-are-not-imported` | `src/` importing `tools/` | |
| `workspace-imports-resolve` | an `@tutors/` import that cannot be resolved, so a rule about it could never fire | yes |
| `no-circular` | any import cycle | |
| `no-orphans` (warning) | a module nothing imports, other than entry points, routes and tools | |

The last new rule is the important one. On rung 4 dependency-cruiser did not read the `exports` map
of a workspace package, so `@tutors/ui-primitives/utils/sanitize` resolved to nothing and no
direction rule could see it. Rung 5 sets `exportsFields` and `conditionNames` in the resolver
options and makes an unresolvable `@tutors/` import an error, so the layer rules are now
enforceable rather than decorative.

## How it works

### Choosing a course at the front door

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant D as routes/+page.ts
  participant CS as courseService
  participant A as determineCourseUrl
  participant H as Course host
  participant K as SvelteKit router
  S->>D: GET /?course=/demo-course/tutors.json
  D->>D: new URL(?course, page) gives http://localhost:5173/demo-course/tutors.json
  D->>CS: getOrLoadCourse("http://localhost:5173/demo-course", fetch)
  CS->>A: determineCourseUrl(input)
  A-->>CS: courseId localhost:5173%2Fdemo-course, courseUrl localhost:5173/demo-course, http://
  CS->>H: fetch http://localhost:5173/demo-course/tutors.json
  H-->>CS: tutors.json
  CS->>CS: decorateCourseTree: every route gets the course id
  CS-->>D: Course, route /course/localhost:5173%2Fdemo-course
  D-->>K: redirect 307 to course.route
  K-->>S: the course home, with the id in its URL and in every card's href
```

`?course=` is kept at the front door only, so rung 4's links still work; from there on the course
travels in the path. The `%2F` is a ladder change: upstream an id with a path in it would be two
URL segments and match no route, and SvelteKit decodes the parameter again before the service sees
it. Rule 0020 opens three courses this way and follows every card on every page; every link keeps
the id, and the chosen document is the only one fetched.

### Following a card to a lab step

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant C as Card in Cards
  participant L as lab/[courseid]/[...loid]/+page.ts
  participant CS as courseService
  participant LL as LiveLab
  participant R as @tutors/runes
  participant P as Context and Lab
  S->>C: clicks a lab card
  C->>L: navigate to lo.route, /lab/<id>/topic-01/unit-1/book-a
  L->>CS: readLab(courseid, url.pathname, fetch)
  CS->>CS: readCourse: from the cache, sets currentCourse
  CS->>CS: last segment starts with book, so keep the whole path
  CS->>CS: loIndex.get(path), convert the lab's markdown once
  CS->>LL: new LiveLab(course, lab, labId), cached in labs
  CS->>R: currentLo = the lab
  CS-->>L: LiveLab
  L->>LL: setFirstPageActive(), or setActivePage(step) for /…/book-a/02
  L->>R: currentLabStepIndex = liveLab.index
  L-->>P: { lab }
  P-->>S: breadcrumbs, the step list, the step's sanitised HTML, previous and next
```

A card's `href` is simply the learning object's `route`, which the author side wrote with a
`{{COURSEURL}}` hole and the service filled with the course id. Nobody in the reader builds a URL.
For a lab, the service strips the last segment unless it is the lab's own folder (`book-…`), and the
segment it stripped chooses the step. Every other kind is one `loIndex` lookup by the whole path,
in `readLo`; a topic is looked up in `topicIndex`, in `readTopic`, which is the next flow.

### A unit's route opens the page that holds it

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant B as Breadcrumbs
  participant T as topic/[courseid]/[...loid]/+page.ts
  participant CS as courseService
  participant C as Composite and Units
  S->>B: clicks the crumb for unit-1
  B->>T: navigate to the unit's route, which is its topic's route
  T->>CS: readTopic(courseid, url.pathname, fetch)
  CS->>CS: topicIndex.get(path), never loIndex
  alt a topic owns the route
    CS-->>T: the topic
  else a unit at the course root
    CS-->>T: the course
  end
  T-->>C: { topic }
  C-->>S: the page, with the unit drawn inside it as a panel
```

This is how the reader lives with the defect rung 4 measured. A unit writes no path segment of its
own, so it is given its topic's route, and `loIndex` (a `Map`, last writer wins) may hold the unit
rather than the topic for that key. Topics have an index of their own, as upstream, so the shared
route always finds the page the unit sits on. Rule 0018 opens the route of every unit and side unit
in both fixtures and checks the page that comes back draws it; make `readTopic` read `loIndex` and
seven tests fail.

## Data

```mermaid
classDiagram
  class Lo {
    type: string
    id: string
    title: string
    route: string
    contentHtml?: string
    hide: boolean
    breadCrumbs?: Lo[]
  }
  class Composite {
    los: Lo[]
    panels: Panels
    units: Units
  }
  class Course {
    courseId: string
    courseUrl: string
    loIndex: Map~string, Lo~
    topicIndex: Map~string, Topic~
    wallMap?: Map~string, Lo[]~
  }
  class Topic
  class Lab {
    los: LabStep[]
    pdf: string
  }
  class LabStep {
    id: string
    title: string
    shortTitle: string
    contentHtml?: string
  }
  class LiveLab {
    lab: Lab
    steps: string[]
    index: number
    chaptersHtml: Map~string, string~
    setFirstPageActive()
    setActivePage(step)
    nextStep() string
    prevStep() string
  }
  class CourseService {
    <<interface>>
    courses: Map~string, Course~
    labs: Map~string, LabService~
    notes: Map~string, Note~
    readCourse(courseId, fetch) Course
    readTopic(courseId, topicId, fetch) Lo
    readLab(courseId, labId, fetch) LabService
    readLo(courseId, loId, fetch) Lo
    readWall(courseId, type, fetch) Lo[]
  }
  class CourseAddress {
    courseId: string
    courseUrl: string
    protocol: string
  }
  class Runes {
    <<@tutors/runes>>
    currentCourse: Course
    currentLo: Lo
    currentLabStepIndex: number
    courseProtocol: string
  }
  Lo <|-- Composite
  Composite <|-- Course
  Composite <|-- Topic
  Lo <|-- Lab
  Lab *-- LabStep
  LiveLab --> Lab
  CourseService --> Course : caches
  CourseService --> LiveLab : caches
  CourseService ..> CourseAddress : determineCourseUrl
  CourseService ..> Runes : sets
```

`Lo`, `Composite`, `Course`, `Topic`, `Lab` and `LabStep` are `@tutors/model`'s types, unchanged
from rung 4 and shown with only the fields the routes use. `CourseService` and `LabService` (which
`LiveLab` implements) are in `services/course/src/course/types.ts`; the `courses` and `labs` maps are
the service's caches. `CourseAddress.protocol` is `"https://"` or
`"http://"`. "Runes" is not a class: it stands for the four exported values of `@tutors/runes`, each a
`$state` with a `value` getter and setter.

## Design decisions

### 1. The whole path is the key

- **Decision:** a route's `load` hands `url.pathname` to the course service, which looks it up in
  the index `decorateCourseTree` built from each learning object's `route`. This is the mono-repo's
  lookup, unchanged.
- **Context:** rung 4 measured that `route` is not unique: a unit shares its topic's route, and
  three units at the demo course's root share the course's.
- **Alternatives considered:** navigating by the id chain (the folder names), which an earlier
  version of rung 4 did; fixing `route` in the format so it is unique.
- **Why:** the ladder promises that what you read is what you will meet in the mono-repo, so the
  lookup is lifted rather than redesigned. Changing `route` would change the published contract,
  every generated site's URLs and every deep link into the real reader (`the-routes.md`).
- **Consequences:** the defect is lived with rather than fixed, and decision 2 is the price.
  `tests/unit/route-measurement.test.ts` keeps it measured (28 pages and 22 distinct routes in the
  demo course on this rung), so a fix upstream would show up as a failing test.
- **Revisited in:** no later rung changes the lookup.

### 2. Topics have their own index, and units never own a page

- **Decision:** `readTopic` reads `topicIndex`, never `loIndex`, and falls back to the course. A unit
  or side unit is drawn as a panel inside the page that holds it.
- **Context:** `loIndex` keeps the last writer for a shared route, which can be a unit.
- **Alternatives considered:** giving units pages of their own, as the static generator does for the
  three root units of the demo course.
- **Why:** it is the mono-repo's behaviour, and it means a breadcrumb to a unit opens the page the
  unit is drawn on.
- **Consequences:** Rule 0019's comparison with the static site has written exceptions: three root
  units and one panel note are static pages with no reader page of their own.
- **Revisited in:** not changed by a later rung.

### 3. The course id is the course's address

- **Decision:** every route is `/<kind>/<course id>/…`, and the id is where the course is published
  (`reference-course` means `reference-course.netlify.app`; a host keeps its name). `?course=` survives
  only at the front door. A ladder change writes `/` in an id as `%2F`.
- **Context:** on rung 4 the course was named in the query string, which no link carries to the next
  page.
- **Alternatives considered:** appending `?course=` to every link; allowing the id to span several
  URL segments.
- **Why:** this is how the mono-repo identifies a course, so every link the course writes already
  carries the id. The `%2F` is the smallest change that lets a course below a path (such as
  `/demo-course/` in the browser tests) be one segment (rung 5's design, "As built").
- **Consequences:** an id carries no protocol. A deep link to a course first chosen as `http://…` is
  opened cold over https, unless it is `localhost` or an IP address; upstream behaves the same.
- **Revisited in:** no rung changes the address. Upstream's `/` lists a signed-in student's courses;
  the ladder's `the-routes.md` leaves that to [rung 7](../../rung-07-auth-and-data/docs/architecture.md), which brings
  the account.

### 4. Three layers of components, one way

- **Decision:** `@tutors/ui-components` may use navigation and primitives, navigation may use
  primitives, and nothing under `services/` or `platform/` may import UI. Four dependency-cruiser
  rules enforce it, and the cruiser now resolves package `exports` so that they can.
- **Context:** the mono-repo's reader is built from these three layers; rung 4 had them in name only,
  and its cruiser could not see subpath imports.
- **Alternatives considered:** keeping rung 4's `learning-objects/` folder and a single components
  package.
- **Why:** the rung-10 names from the start, and a direction a contributor cannot break by accident.
  Mutation runs recorded in the design (an import from primitives to navigation, navigation to
  components, a service to UI, platform to a service) were each caught.
- **Consequences:** the shell and breadcrumbs cannot receive the current page from a component above
  them, which is what makes decision 5 necessary.
- **Revisited in:** [rung 6](../../rung-06-reader-features/docs/architecture.md) adds a floor beneath primitives:
  `ui/themes` and `ui/accessibility`, which import no other UI.

### 5. Shared page state in `platform/runes`, five rungs early

- **Decision:** `@tutors/runes` holds `currentCourse`, `currentLo`, `currentLabStepIndex` and
  `courseProtocol` as Svelte 5 runes. The course service writes them as it reads; any component
  reads them.
- **Context:** the breadcrumbs, the top bar and the lab pager need to know which course and page are
  open, and they sit in the shell, far from the route that loaded it.
- **Alternatives considered:** threading props through every layer; reading `page.data`, as rung 4's
  layout did.
- **Why:** upstream does exactly this, and the navigation needs it now; the plan had runes at rung
  10 (`docs/design/README.md`, "Changes to the plan").
- **Consequences:** `platform/` exists on this rung, with a rule that it imports nothing above it.
  State that outlives a page is easy to get wrong (rung 6 found the navigation column marking a
  preloaded step instead of the visible one).
- **Revisited in:** [rung 6](../../rung-06-reader-features/docs/architecture.md) adds `platform/i18n` beside it, and
  reads the lab step from the address rather than the rune.

### 6. The sanitiser arrives with the first course HTML

- **Decision:** every `{@html}` of course content goes through `sanitizeHtml` in
  `@tutors/ui-primitives/utils/sanitize` (DOMPurify, with the mono-repo's iframe host allow-list).
  Marp slides are sanitised one section at a time.
- **Context:** `Note` and `Lab` draw course HTML inside the reader's origin; the plan placed the
  sanitiser at rung 7, with content from other people.
- **Alternatives considered:** waiting for rung 7; trusting courses built by the author.
- **Why:** `Note` and `Lab` are not lifted without it, and the reader can be pointed at any course
  with `?course=`.
- **Consequences:** Rule 0021 builds a course with script in a note, a lab and a topic, and checks
  none of it reaches the page.
- **Revisited in:** not changed later.

### 7. Small tables where upstream asks a service

- **Decision:** the card icons are a table in `Icon.svelte` and the type colours a table in
  `Card.svelte`; `isLoVisibleToStudent` becomes `!lo.hide`; a lab's step list is a disclosure at
  every width.
- **Context:** upstream asks the theme service for icons and colours, asks `rbacService` about locks,
  and moves the step list into the course navigation column. None of those exists yet.
- **Alternatives considered:** lifting the theme service and the column now, which would pull in
  most of rung 6.
- **Why:** each is the smallest change that keeps this rung to one idea (rung 5's design,
  "As built").
- **Consequences:** everyone sees one theme, in English, and the walls have routes but no links.
- **Revisited in:** [rung 6](../../rung-06-reader-features/docs/architecture.md) (themes, the column and the wall
  links) and [rung 7](../../rung-07-auth-and-data/docs/architecture.md) (locks).

### 8. Coverage by Rule, not by argument

- **Decision:** Rule 0017 draws every page of both fixtures, follows every card through the real
  route `load`, and checks that the object that comes back is the card's own object. Anything with no
  page of its own is on a written list with its reason.
- **Context:** "every card navigates" is a claim about every card, which no hand-picked test proves.
- **Alternatives considered:** a browser test per kind of page.
- **Why:** object identity is a stronger check than a matching title, and running the loads in the
  component project keeps it fast enough for `pnpm check`.
- **Consequences:** the walk found a real upstream bug (`Cards.svelte` reading
  `properties.ignorepin` unguarded) and made the demo fixture gain a panel talk, a panel note and a
  podcast. Quiz, notebook and whiteboard are on the written list until rung 8.
- **Revisited in:** [rung 8](../../rung-08-live/docs/architecture.md) brings routes for the three dynamic
  kinds.

## For contributors

Start with one route, say `src/apps/reader/src/routes/(course-reader)/lab/[courseid]/[...loid]/+page.ts`,
and follow it into `src/services/course/src/course/services/course.svelte.ts` (`readLab`) and
`live-lab.ts`. Then read `src/ui/components/src/structure/Context.svelte`, which every non-composite
page is drawn inside. `docs/the-routes.md` tells the same story in prose.

```bash
pnpm check        # svelte-check and tsc, dependency-cruiser, knip, then the node and component projects
pnpm test:e2e     # builds the reader, serves it on :4173, drives Chromium offline
pnpm release:check  # pnpm check, then whether the version, changelog, licence and bump allow a release
pnpm release:pack   # the demo site, the schema and the built reader with its manifest, into release-artefacts/
pnpm release:verify # the same browser tests, against the packed archive served as plain files
```

| Check | Guards |
|---|---|
| `.dependency-cruiser.cjs` | the layer directions and browser rules above; unresolvable `@tutors/` imports |
| `tests/architecture/packages.test.ts` | manifests match imports; `exports` only; `reports/api-surface.md` current; no `node:` in the eight browser packages; the reader's exact dependencies |
| `tests/bdd/features/navigation.feature` | Rules 0017 to 0021: coverage, units, the static site compared, `?course=`, sanitising |
| `tests/component/reader.test.ts` | cards as links, hidden objects, the lab's steps and keys, breadcrumbs |
| `tests/unit/course-address.test.ts` | `determineCourseUrl`: ids, hosts, protocols and `%2F` |
| `tests/unit/route-measurement.test.ts` | the non-unique routes, still measured |
| `tests/bdd/features/developer/release.feature` | Rules 0064 to 0072: a release, the one version, the reader built once with its manifest, the version in one place, the routes in the contract, and the archive served to the browser tests; `tests/unit/release*.test.ts` the parts of `tools/release/` |
| `tests/component/tutors-version.test.ts` | the footer shows the version once, inside `data-tutors-build="version"` |
| `tests/e2e/version.spec.ts` | the rendered page carries the version only in the marked element |
| `tests/e2e/navigation.spec.ts` | home to lab and back, a cold deep link, `?course=` through clicks and reloads, pdf.js and Marp, a unit's breadcrumb, styles from the components, a wall |

Mistakes the checks catch: a route that builds its own URL instead of using `lo.route`; a service or
`platform/runes` importing a component; a primitive importing navigation; an `{@html}` without
`sanitizeHtml` (Rule 0021); a new kind of card with no route and no entry on the written list
(Rule 0017); a subpath import not in the package's `exports`; a utility class used only inside a
component package that `app.css` does not `@source`, which only the browser suite sees.

The component project runs offline: `tests/component/setup.ts` stops happy-dom loading iframes,
scripts and stylesheets and answers any request for another machine with an empty 404, and
`tests/support/sveltekit-app.ts` stands in for `$app/*`. A test that needs the network is a test that
will fail in CI.

## Deliberately left out

- **A view of the whole course.** No course tree, search or calendar, and nothing links to the walls.
  Rung 6.
- **Choice of appearance and language.** One theme, one code style, a fixed reading width, English
  labels. Rung 6 brings `@tutors/themes`, persisted preferences and `platform/i18n`.
- **"My courses".** The front door opens one course. Upstream it lists a signed-in student's
  courses; rung 7 brings the account.
- **Locks and roles.** Hidden is the only rule about who sees what. Rung 7.
- **Quiz, notebook and whiteboard pages.** Rung 8.
- **Adobe's PDF viewer.** Every PDF is drawn with pdf.js; the Adobe viewer needs a client id and a
  script from Adobe's site, and returns with the full application configuration at rung 10.
