# Rung 6: architecture

Rung 6 lets the reader adapt to the person reading. A student can choose a theme, light or dark, a
code style, a reading width and one of six languages, and each choice is kept in the browser and
read back on the next visit. The reader gains the mono-repo's course navigation column (a lab's
steps, the course tree, the course's own calendar, its information and companions), a search
palette and a Resources page that at last links the walls. Every kind of page is checked with axe
in light, dark and high contrast, and the tree, menus, sidebar and calendar by keyboard. Run
`pnpm dev`, open Preferences from the top bar and reload; `pnpm check` and `pnpm test:e2e` prove it.
This rung completes the static reader: everything after it needs a server.

**What changed since rung 5** ([rung 5's architecture](../../rung-05-routes/docs/architecture.md)):

- Three new packages. `@tutors/i18n` (`src/platform/i18n`): `t()`, the `locale` rune and the
  mono-repo's six message catalogues, whole. `@tutors/themes` (`src/ui/themes`): the theme service,
  the Fluent icon set, the type colours and the theme stylesheets, replacing rung 5's
  `ui/themes/mono` folder of CSS. `@tutors/a11y` (`src/ui/accessibility`): reduced motion, a focus
  trap and live-region announcements.
- `@tutors/ui-primitives` gains `Menu`, `Sidebar`, `LoContextTreeView` and `LoReference`;
  `@tutors/ui-navigators` gains the course navigation column, Preferences (`LayoutMenu` and four
  switchers), the course tree, the calendar, course information and the search palette.
- A new route, `search/[courseid]`, the Resources page with type filters and the wall links.
- Rung 5's tables move into the theme service: icons from `themeService.getIcon`, colours from
  `loTypeColour`. Every label becomes a `t()` call.
- A new dependency-cruiser rule makes `ui/themes` and `ui/accessibility` the floor of the UI.
- Rules 0022 to 0029 (`preferences.feature`, `finding.feature`), and a third Playwright file,
  `preferences.spec.ts`, with the axe and keyboard tests.
- The demo fixture gains a four-week `calendar.yaml`.
- The release kit of rungs 1 to 5, carried up: one version at the root, every package at `0.0.0`,
  the reader built once, shipped with a manifest and tested as shipped, and the version shown in
  the footer's one marked element, now after the translated label. The keys the reader stores in
  the browser, with the values each accepts, and the message keys join the contract
  `release:check` compares (`tools/release/stored.ts`); an upgrade test starts the reader on what
  the last release stored. `release:check` runs the six-language test and a new offline
  accessibility test by name, and `release:verify` refuses unless the axe tests ran
  ([the-release.md](the-release.md)).

## System context

```mermaid
C4Context
  title Rung 6: system context
  Person(student, "Student", "Reads a course, chooses a theme, a language and a reading width, searches")
  Person(author, "Course author", "Writes the course folder, including calendar.yaml, and runs tutors build")
  System(tutors, "Tutors rung 6", "The tutors CLI and the complete static reader")
  Person(contributor, "Contributor", "Runs pnpm dev, pnpm check and pnpm test:e2e")
  System_Ext(host, "Course host", "Serves tutors.json, PDFs and pictures with CORS")
  System_Ext(media, "Video hosts and Iconify", "Embedded players; Iconify's icon API")
  Rel(student, tutors, "Reads and adapts")
  Rel(author, tutors, "Builds a course with")
  Rel(contributor, tutors, "Changes and checks")
  Rel(tutors, host, "Fetches the course and its files")
  Rel(tutors, media, "Embeds videos, fetches icons")
  UpdateRelStyle(tutors, host, $offsetX="-200")
  UpdateRelStyle(tutors, media, $offsetX="40")
  UpdateRelStyle(contributor, tutors, $offsetY="-20")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

Nothing new crosses the edge of the system. The preferences could have needed an account to keep
them in; on this rung they stay in the student's own browser, and the reader still has no server.
The calendar is not a new outside system either: it is a file in the course, which the generator
already copies into `tutors.json`.

## Containers

```mermaid
C4Container
  title Rung 6: containers
  Person(student, "Student")
  System_Boundary(browser, "The student's browser") {
    Container(reader, "Tutors reader", "SvelteKit 3, Svelte 5, Vite, Tailwind 4, Skeleton 5", "A single-page app: typed routes, the course navigation column, Preferences, search")
    ContainerDb(storage, "Browser storage", "localStorage and a cookie", "localStorage: theme, modeCurrent, cardStyle, fullWidthReading, codeTheme. Cookie: locale, kept a year")
  }
  System_Boundary(rung, "Rung 6 workspace") {
    Container(cli, "tutors CLI", "Node 24, TypeScript", "website, build and validate")
    ContainerDb(json, "tutors.json and assets", "Files", "Built from the fixtures by build-reader-course into the reader's static/")
  }
  Rel(student, reader, "Reads and chooses")
  Rel(reader, storage, "Reads on start, writes on change")
  Rel(reader, json, "Fetches over HTTP")
  Rel(cli, json, "Writes")
  UpdateRelStyle(reader, json, $offsetX="10", $offsetY="10")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="2")
```

The new data stores are the browser's own. Four preferences and the card style are keys in
`localStorage`; the language is a cookie, as upstream, because upstream's server reads it to choose
a language before it renders (the ladder's reader reads the same cookie in the browser, in the root
`+layout.ts`). Nothing about a preference leaves the browser it was chosen in. The CLI and
`tools/build-reader-course.ts` are unchanged from rung 5.

## Components

```mermaid
C4Component
  title Rung 6: where each preference lives
  Container_Boundary(app, "@tutors/reader") {
    Component(rootload, "routes/+layout.ts", "SvelteKit load", "initLocaleFromCookie(document.cookie)")
    Component(rootlayout, "routes/+layout.svelte", "Svelte", "themeService.initDisplay(); sets locale; keeps html lang equal to it")
  }
  Container_Boundary(nav, "@tutors/ui-navigators") {
    Component(menu, "LayoutMenu", "Svelte", "Preferences: LanguageSwitcher, AppearanceSwitcher, ThemeSwitcher, CodeThemeSwitcher")
  }
  Container_Boundary(themes, "@tutors/themes") {
    Component(themesvc, "themeService", "Svelte 5 runes", "setTheme, setDisplayMode, setCardStyle, setFullWidthReading; getIcon; falls back to defaults")
  }
  Container_Boundary(i18n, "@tutors/i18n") {
    Component(t, "t, locale, setLocale", "TypeScript", "Six catalogues of 433 keys; current language, then English, then the key")
  }
  Container_Boundary(md, "@tutors/course markdown") {
    Component(code, "markdownService.setCodeTheme", "Shiki", "currentCodeTheme, read from localStorage when the module loads")
  }
  Rel(rootload, t, "Reads the cookie with")
  Rel(rootlayout, themesvc, "initDisplay")
  Rel(menu, themesvc, "Theme, mode")
  Rel(menu, t, "setLocale")
  Rel(menu, code, "Code style")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="3")
```

Each preference is owned by the package whose job it is, and the Preferences menu only calls them.
The theme service owns the theme, light or dark, the card style and the reading width (the width is
switched from `WidthToggle` beside a note or lab, not from the menu). `@tutors/i18n` owns the language.
The code style belongs to the markdown service in `@tutors/course`, because changing it means
converting code blocks again, and `CodeThemeSwitcher` passes it a `reconvert` callback for the course
on screen. Every one of them is read back on start, before the first page draws: the root layout
calls `themeService.initDisplay()`, the root load reads the language cookie, and the code style is
read when its module is imported.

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
    themes["@tutors/themes"]
    a11y["@tutors/a11y"]
  end
  subgraph services["src/services"]
    course["@tutors/course"]
  end
  subgraph platform["src/platform"]
    i18n["@tutors/i18n"]
    runes["@tutors/runes"]
  end
  subgraph coursearea["src/course"]
    gen["@tutors/gen"]
    rules["@tutors/rules"]
    model["@tutors/model"]
    types["@tutors/types"]
  end
  cli --> gen & rules
  reader --> components
  components --> navigators --> primitives --> themes
  navigators --> a11y
  components & navigators --> course
  primitives --> i18n
  themes & a11y & i18n --> runes
  course --> runes
  runes --> model
  course --> types
  gen --> model --> types
  rules --> types
  themes -. "forbidden" .-x primitives
  a11y -. "forbidden" .-x themes
  course -. "forbidden" .-x themes
```

Each arrow is a dependency declared in a `package.json`, and `tests/architecture/packages.test.ts`
keeps the manifests and the imports in step. The drawing leaves out the shortcuts that would make it
unreadable: the reader depends on every package in `ui/`, `services/` and `platform/` except
`@tutors/a11y`; the components and navigation also use `@tutors/i18n`, `@tutors/runes`,
`@tutors/themes` and `@tutors/model`, and the components use primitives; primitives and themes use
`@tutors/model`; the course service uses `@tutors/model`. The rules in `.dependency-cruiser.cjs`:

| Rule | Forbids | On this rung |
|---|---|---|
| `course-types-import-nothing` | `course/types` importing anything outside itself | |
| `course-does-not-import-apps-or-ui` | `course/` importing `apps/`, `services/` or `ui/` | |
| `rules-knows-no-generator` | the validator importing the generator | |
| `site-knows-no-authoring` | static rendering importing folder parsing | |
| `platform-imports-no-services-ui-or-apps` | `platform/` (now `runes` and `i18n`) importing anything above it | covers `i18n` |
| `services-import-no-ui` | `services/` importing `ui/` or `apps/`, which is why the course service may not register icons with the themes | |
| `primitives-import-no-navigation-or-components` | primitives importing the layers above them | |
| `themes-and-accessibility-import-no-other-ui` | `ui/themes` or `ui/accessibility` importing any other UI package, each other included | new |
| `navigation-imports-no-components` | navigation importing components | |
| `only-apps-compose` | anything but `src/apps/` and `tools/` importing an app | |
| `browser-packages-do-not-import-generator` | any browser package (now with `platform/i18n`, `ui/themes`, `ui/accessibility`) importing `course/generator/` | widened |
| `browser-packages-use-no-node-builtin` | the same packages importing a `node:` builtin | widened |
| `tools-are-not-imported` | `src/` importing `tools/` | |
| `workspace-imports-resolve` | an `@tutors/` import that cannot be resolved | |
| `no-circular` | any import cycle | |
| `no-orphans` (warning) | a module nothing imports, other than entry points, routes and tools | |

The UI is now five layers, read from the top: components, navigation, primitives, and a floor of
themes and accessibility that every layer may use and that may use none of them. The area direction
is unchanged: `course ← platform ← services ← ui ← apps`.

## How it works

### A preference survives a reload

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant M as LayoutMenu switchers
  participant TS as themeService
  participant I as @tutors/i18n
  participant B as localStorage and cookie
  participant L as root +layout.ts and +layout.svelte
  S->>M: chooses the dyslexia theme and French
  M->>TS: setTheme("dyslexia")
  TS->>TS: known theme? otherwise "tutors"
  TS->>B: localStorage.theme = dyslexia
  TS-->>S: html data-theme="dyslexia"
  M->>I: setLocale("fr")
  I->>B: cookie locale=fr
  I-->>S: labels from t() redraw, html lang="fr"
  S->>L: reloads the page
  L->>I: initLocaleFromCookie(document.cookie)
  I-->>L: "fr", if it is a supported language, otherwise "en"
  L->>TS: initDisplay()
  TS->>B: read theme, modeCurrent, cardStyle, fullWidthReading
  TS->>TS: each value checked, an unknown one becomes its default
  L-->>S: the page in the dyslexia theme, in French
```

A stored value is not a trusted one: an older reader, another tab or somebody at the console may
have written it. Upstream already fell back for an unknown theme, code style or language; the
ladder's theme service also checks the mode and card style against the values it offers (a ladder
change, and an upstream finding). Rule 0024 holds all five preferences to surviving a fresh start
and Rule 0025 checks that eight corrupt stored values start at their defaults. In the component
project "a fresh start" means the modules are imported again with only storage and cookies kept;
`preferences.spec.ts` does the real reload.

### A course's companions get their own icons

```mermaid
sequenceDiagram
  autonumber
  participant R as route load
  participant CS as courseService
  participant RU as @tutors/runes
  participant CL as (course-reader)/+layout.svelte
  participant TH as registerCompanionIcons
  participant TS as themeService
  participant CN as CourseNavigation
  R->>CS: readCourse(courseid, fetch)
  CS->>RU: currentCourse = course
  RU-->>CL: $effect.pre runs
  CL->>TH: registerCompanionIcons(course)
  TH->>TS: addIcon(key, icon) for each companion in properties
  CN->>TS: getIcon(companion type)
  TS-->>CN: the course's own icon, such as mdi:school
```

Upstream, the course service registers these icons while it decorates the course, which makes
`services/course` import `ui/themes`. The ladder keeps the area direction instead: the function
lives in `@tutors/themes` and the reader's course layout calls it as a course becomes current, before
the navigation draws. `services-import-no-ui` fails if a service imports the themes, and Rule 0027
checks the reader still draws the course's own icon.

### From a search to the highlighted words

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant SB as SearchButton palette
  participant RS as resource-search.ts
  participant K as SvelteKit router
  participant CL as (course-reader)/+layout.svelte
  S->>SB: Ctrl+K, types "outline"
  SB->>RS: findResources(los, query, type, visible)
  RS-->>SB: results with excerpts, hidden objects left out
  S->>SB: Enter on a result
  SB->>RS: withHighlight(lo.route, query)
  RS-->>SB: route?highlight=outline
  SB->>K: goto(href)
  K->>CL: afterNavigate
  CL->>RS: revealMatches(main, words)
  RS-->>S: matches highlighted with the CSS Custom Highlight API, first one scrolled into view
```

The Resources page at `/search/<course id>` uses the same functions with type filters, and is where
the walls are linked, as upstream. A result's link is the learning object's `route` plus the words,
so the course id, `%2F` and all, comes along. Rule 0028 follows every result back through the route
loads in a course published below a path; Rule 0029 opens every wall the page links.

## Data

```mermaid
classDiagram
  class Course {
    courseId: string
    properties: Properties
    calendar?: Properties
    courseCalendar?: Calendar
    hasCalendar: boolean
    companions: IconNavBar
    wallBar: IconNavBar
  }
  class Calendar {
    title: string
    year?: number
    weeks: WeekType[]
    currentWeek?: WeekType
  }
  class WeekType {
    title: string
    type: string
    date: string
    dateObj: Date
    weekNumber?: number
    assessment?: Assessment
  }
  class Assessment {
    name: string
    due: string
    percentage: number
    submission: string
  }
  class IconNavBar {
    show: boolean
    bar: IconNav[]
  }
  class ThemeService {
    <<interface>>
    themes: Theme[]
    currentTheme
    lightMode
    cardStyle
    fullWidthReading
    initDisplay()
    setTheme(theme)
    setDisplayMode(mode)
    setCardStyle(style)
    setFullWidthReading(full)
    getIcon(type) IconType
    addIcon(type, icon)
  }
  class Theme {
    name: string
    icons: IconLib
  }
  class I18n {
    <<@tutors/i18n>>
    SUPPORTED_LOCALES: en, fr, de, it, es, ga
    locale: SupportedLocale
    t(key) string
    setLocale(locale)
    initLocaleFromCookie(cookie) SupportedLocale
  }
  Course --> Calendar : initCalendar
  Calendar *-- WeekType
  WeekType --> Assessment
  Course --> IconNavBar
  ThemeService *-- Theme
```

`Course`, `Calendar`, `WeekType`, `Assessment` and `IconNavBar` are `@tutors/model`'s types, unchanged
since rung 4; what is new is that the reader draws them. `initCalendar`, called while the course is
decorated, turns the raw `calendar` from `calendar.yaml` into `courseCalendar` and marks the current
week. `ThemeService` and `Theme` are in `src/ui/themes/src/types.ts`; `currentTheme`, `lightMode`,
`cardStyle` and `fullWidthReading` are runes (objects with a `value`). "I18n" is not a class: it
stands for what `@tutors/i18n` exports. `MessageKey`, the type of a key, is English's keys, so a key
English lacks does not type-check.

## Design decisions

### 1. Preferences live in the browser, and are distrusted on the way back

- **Decision:** five preferences (theme, light or dark, reading width, code style, language) and the
  card style are kept in `localStorage` and one cookie, read back on start, and checked against the
  values the reader offers.
- **Context:** the reader has no account and no server yet.
- **Alternatives considered:** keeping preferences in memory only; waiting for an account to keep them
  in.
- **Why:** this is upstream's storage, and the student gets a reader that remembers them today.
  Checking on read is the ladder's addition, because a stored value may come from anywhere
  (`the-preferences.md`).
- **Consequences:** a student who moves to another machine starts at the defaults. Rules 0024 and
  0025 and the browser suite hold every preference to surviving a reload and to falling back.
- **Revisited in:** [rung 7](../../rung-07-auth-and-data/docs/architecture.md) brings the account a preference could
  belong to; `the-preferences.md` names it as the rung that fixes this.

### 2. `platform/i18n` at rung 6, with the whole catalogue

- **Decision:** `@tutors/i18n` arrives here, not at rung 7 as first planned, and carries all 433 keys
  in each of English, French, German, Italian, Spanish and Irish, upstream's files unchanged.
- **Context:** the language switcher is a preference, and every label lifted on rungs 4 and 5 was a
  plain English string where upstream calls `t()`.
- **Alternatives considered:** only the keys this rung uses, with a test that the catalogues are
  complete and free of unused keys; leaving i18n for rung 7.
- **Why:** the plan moved i18n to rung 6 to avoid adding strings only to replace them and to lighten
  rung 7 (`docs/design/README.md`). The whole catalogue is the simpler choice: a trimmed copy needs a
  test that knows every way a key is chosen, and each later rung would grow six files again.
- **Consequences:** about eighty of the 433 keys are used here. Rule 0022 proves every language has
  exactly English's keys and every key the source asks for exists. Some words are still English in
  every language, because upstream draws them as literals.
- **Revisited in:** no rung edits the catalogues; rungs 7 to 10 use the keys already there.

### 3. The theme service owns icons and colours

- **Decision:** `@tutors/themes` becomes a package with the theme service, the Fluent icon set, the
  type colours (`loTypeColour`) and the theme stylesheets. Rung 5's tables in `Icon.svelte` and
  `Card.svelte` go.
- **Context:** upstream asks the theme service for every icon and colour, and rung 5 stood in for it.
- **Alternatives considered:** keeping the tables; lifting the Heroicons set as well, which upstream
  writes to and never reads.
- **Why:** lift, then trim. The service is upstream's, less what nothing reads (`cardStyles`, the
  Heroicons set, the card-style switcher).
- **Consequences:** the look changes slightly, because rung 5's table was Heroicons. Iconify still
  fetches each icon from its API, so the offline checks test an icon's name rather than drawing it.
- **Revisited in:** [rung 10](../../rung-10-target/README.md) adds the seasonal themes.

### 4. The reader, not the course service, registers companion icons

- **Decision:** `registerCompanionIcons(course)` lives in `@tutors/themes`, and the
  `(course-reader)` layout calls it when `currentCourse` changes.
- **Context:** upstream's course service imports `ui/themes` to do this, which breaks the ladder's
  area direction.
- **Alternatives considered:** copying upstream and relaxing `services-import-no-ui`.
- **Why:** the direction `course ← platform ← services ← ui ← apps` is what every rule on the ladder
  is built on; one exception would make the rule mean nothing.
- **Consequences:** a deliberate difference from today's mono-repo, checked by Rule 0027 and by a
  mutation recorded in the design (a service importing the themes is caught).
- **Revisited in:** not changed by a later rung.

### 5. Themes and accessibility are the floor of the UI

- **Decision:** `ui/themes` and `ui/accessibility` may import no other UI package, not even each
  other; every UI layer may import them.
- **Context:** primitives now ask the theme service for icons, and the calendar asks `@tutors/a11y`
  about reduced motion. Something has to be at the bottom.
- **Alternatives considered:** putting themes beside primitives, which would let a primitive and the
  theme service import each other.
- **Why:** inferred from the rule's own comment: "every UI layer may use them, so they may use none".
- **Consequences:** `@tutors/themes` and `@tutors/a11y` depend only on `platform/` and `course/`
  packages. A theme that needed a component would have to be redesigned rather than wired in.
- **Revisited in:** [rung 10](../../rung-10-target/README.md) adds `ui/tours` beside them.

### 6. The calendar is the course's own file, and there is no time service

- **Decision:** the calendar is drawn from `courseCalendar`, which `course/model` builds from
  `calendar.yaml` when the course is decorated. No `services/time`.
- **Context:** the plan placed `services/time` at rung 6.
- **Alternatives considered:** lifting `services/time` for the calendar.
- **Why:** `services/time` holds learning analytics for Tutors Time, not the course calendar
  (`docs/design/README.md`, "Changes to the plan").
- **Consequences:** no new service and no new rule; Rule 0026 draws the calendar with the clock fixed
  in its second week, and a course without one offers no calendar button.
- **Revisited in:** [rung 10](../../rung-10-target/README.md) brings `services/time` with Tutors Time.

### 7. Accessibility is checked in a browser, on every kind of page

- **Decision:** axe runs on the course, topic, lab, note, talk, wall and search pages and on the
  calendar, the tree and Preferences, each in light, dark and high contrast; keyboard tests open and
  close Preferences, the tree, the calendar and the phone's sidebar and check that focus returns.
- **Context:** the rung's question is whether the reader adapts to its reader, and a theme that fails
  contrast, or a tree a keyboard cannot use, does not.
- **Alternatives considered:** axe in happy-dom, which cannot compute colours or layout.
- **Why:** only a browser applies the CSS axe measures. The checks found three faults in lifted code:
  the tree branch's name, and a heading order on the wall and search pages.
- **Consequences:** the fixes are ladder changes and upstream findings (a hidden level-2 heading, the
  tree keyed by position, a branch name that starts with its visible text). The browser suite is the
  slowest thing in the rung and stays outside `pnpm check`.
- **Revisited in:** not changed later.

## For contributors

Start with `src/apps/reader/src/routes/+layout.svelte` and `+layout.ts`, which read every preference
back, then `src/ui/themes/src/services/themes.svelte.ts` and `src/platform/i18n/src/index.ts`. For the
navigation, read `src/ui/navigation/src/TutorsShell.svelte` and `CourseNavigation.svelte`.
`docs/the-preferences.md` is the prose version; `docs/the-routes.md` is still the guide to routes.

```bash
pnpm check        # svelte-check and tsc, dependency-cruiser, knip, then the node and component projects
pnpm test:e2e     # builds the reader, serves it on :4173, drives Chromium offline, including axe
pnpm release:check  # pnpm check, then the version, changelog, licence, contract and the two gates
pnpm release:pack   # the demo site, the schema and the built reader with its manifest, into release-artefacts/
pnpm release:verify # the same browser tests, axe included, against the packed archive served as plain files
```

| Check | Guards |
|---|---|
| `.dependency-cruiser.cjs` | the five UI layers, the area direction, the browser rules |
| `tests/architecture/packages.test.ts` | manifests match imports; no `node:` in the eleven browser packages; the reader's exact dependencies |
| `tests/bdd/features/preferences.feature` | Rules 0022 to 0025: complete catalogues, a language chosen, preferences kept, corrupt values defaulted |
| `tests/bdd/features/finding.feature` | Rules 0026 to 0029: the calendar, companion icons, search results, wall links |
| `tests/bdd/features/navigation.feature` | Rules 0017 to 0021 from rung 5, still holding with the new navigation |
| `tests/e2e/preferences.spec.ts` | real reloads, corrupt storage, axe in three looks, keyboard and focus, reduced motion, the theme stylesheets, search |
| `tests/unit/accessibility.test.ts` | the Svelte compiler's accessibility warnings, as failures, in every component |
| `tests/bdd/features/developer/release.feature` | Rules 0064 to 0074, 0076 and 0077: a release, the one version, the reader built once with its manifest, the version in one place, the routes, preferences and message keys in the contract, the archive served to the browser tests, the gates and the axe sweep; `tests/unit/release*.test.ts` the parts of `tools/release/` |
| `tests/bdd/features/developer/upgrade.feature` | Rule 0075: the preferences the last release stored still load |
| `tests/component/tutors-version.test.ts` | the footer shows the version once, inside `data-tutors-build="version"` |
| `tests/e2e/version.spec.ts` | the rendered page carries the version only in the marked element |

Mistakes the checks catch: a label written as a literal instead of `t()` with a key English has
(the type check); a key added to English and not to the other five (Rule 0022); a new preference
that is not read back, or is trusted as stored (Rules 0024 and 0025); a service or `platform/`
package importing the themes; a theme or accessibility module importing a primitive; a dialog that
does not return focus to the button that opened it; a colour pair that fails contrast in one of the
three looks; a preference key renamed, or a theme dropped, in a minor release (Rule 0073); a
preference that the last release stored and this one cannot read (Rule 0075); a click handler on a
`<div>` with no keyboard handler (the offline accessibility test).

## Deliberately left out

- **Preferences that follow the student.** They stay in one browser. Rung 7 brings the account.
- **"My courses".** The front door still opens one course. Rung 7.
- **Locks and roles.** Search and the tree leave out only what the author hid. Rung 7.
- **A server.** The reader is still static files. Rung 7 adds SvelteKit's Node adapter.
- **Quizzes, notebooks, whiteboards and presence.** Rung 8.
- **Guided tours, seasonal themes, Tutors Time and `services/time`.** Rung 10.
- **`MenuItem`, `CourseTitle` and `TutorsTitle`.** `MenuItem` serves only the profile menus (rung 7);
  nothing in the mono-repo imports the two titles.
