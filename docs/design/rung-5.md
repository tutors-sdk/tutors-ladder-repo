# Rung 5 design: every card navigates

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** rung 4's cards are dead ends. **Adds:** typed routes, component layers,
shared page state.

```text
rung-05-routes/src/
├─ apps/reader/src/routes/(course-reader)/
│  ├─ course/[courseid]/                       as rung 4
│  ├─ topic · lab · note · tutorial/[courseid]/[...loid]/
│  ├─ talk · paneltalk · video/[courseid]/[...loid]/
│  └─ wall/[type]/[courseid]/
├─ services/course/src/
│  ├─ course/                                  readLo · readTopic · readLab · readWall · live-lab
│  └─ markdown/                                code highlighting, Marp and Mermaid
├─ platform/runes/                             currentCourse · currentLo · current lab step
└─ ui/
   ├─ primitives/                              + LoReference · sanitize
   ├─ components/src/
   │  ├─ content/                              Note · Video · Podcast · lab/ · talk/
   │  ├─ layout/                               Card · Cards · Panels · Units · Wall
   │  └─ structure/                            Composite · Context · LoContext
   └─ navigation/                              + SecondaryNavigator · Breadcrumbs · titles
```

- Rung 4's `components/src/learning-objects/` folder is flattened to the rung-10 names.
- The URL carries the id chain (`[...loid]`). Lookup matches the real reader: the whole path is the
  key into `loIndex`. Units and side panels share their topic's route, so they render inside the
  topic and never own a page.
- `sanitize` (DOMPurify) arrives here, because `Note` and `Lab` depend on it.
- **Trimmed:** locks, translations, theme switching and Adobe's PDF viewer.

**Proof**

- A route-coverage test walks both fixture courses. Every offered card either resolves to its own
  page or is on a short written list: external links, downloads, and the kinds held for rung 8.
- It also compares the reader's pages with the static generator's.
- Browser tests: home → topic → lab → next step → back, and a deep link opened cold.

**Leaves open:** everyone gets the same appearance, in English, with no view of the whole course.

## As built

**Deviations.** Each is the smallest change that let the rung work; the reasons are in
[`rung-05-routes/docs/the-routes.md`](../../rung-05-routes/docs/the-routes.md).

- **A course id below a path is one segment.** `determineCourseUrl` writes `/` in the id as `%2F`,
  so `/course/[courseid]` matches `localhost:4173/demo-course`. Without it, `?course=` could only
  name a course at the root of a host. Upstream ids are unchanged by this.
- **`?course=` is kept, at the front door only.** `/` resolves it, loads the course and redirects
  to the course's route; from there the id travels in the path, as upstream.
- **Not lifted:** `LoReference`, `LoContext` and the course titles (`CourseTitle`, `TutorsTitle`).
  In the mono-repo's reader the first two are unused and the titles serve only the course tree,
  which is rung 6's. `WidthToggle` is a reading preference, also rung 6's.
- **Small tables where upstream asks a service.** The card icons are a table in `Icon.svelte` and
  the type colours a table in `Card.svelte`, where upstream asks the theme service (rung 6).
  `isLoVisibleToStudent` and `isLoCardVisible` become `!lo.hide`, which is what they reduce to
  without locks.
- **A lab's step list is a disclosure at every width.** Upstream it moves into the course
  navigation column on a wide screen; that column is rung 6's.
- **One upstream bug fixed.** `Cards.svelte` read `properties.ignorepin` unguarded, so a course
  with no `properties.yaml` never showed its cards. One `?.`, marked as a ladder change.
- **dependency-cruiser resolves package `exports`.** It left every `@tutors/` subpath import
  unresolved before, so no rule about one could fire; an unresolvable `@tutors/` import is now an
  error too.
- **The demo fixture gains a panel talk, a panel note and a podcast**, the static kinds it had no
  example of, each with a picture (the static generator writes an empty `<img src>` without one).
  The route measurement moves from 25 pages and 19 distinct routes to 28 and 22.

**Measured proof**

| | minimal-course | demo-course |
|---|---|---|
| learning objects (lab steps excluded) | 11 | 27 |
| pages drawn by following every card from home | 3 | 6 |
| cards followed inside the reader, each opening its own object | 6 | 14 |
| cards leading out (web, github, archive) | 3 | 3 |
| static generator pages | 7 | 19 |
| reader pages from cards | 7 | 15 |
| static pages with no reader page | 0 | 4: three root units, one panel note |
| reader pages with no static page | 0 | 0 |

- **Route coverage** (`navigation.feature`, Rule 0017): every card's href is loaded through the
  real route `load`, and the object returned must be the card's own object. Written exceptions:
  `unit`, `side`, `panelnote`, `panelvideo`, `paneltalk` and `podcast` are drawn in place (each
  checked on its page); `web` and `archive` link out; `github` carries `githubid` as written,
  which in the fixture is a bare repository id. Quiz, notebook and whiteboard are rung 8's and
  appear in neither fixture. Every lab step is opened by its own URL.
- **Units** (Rule 0018): every unit's route opens the page that holds it and draws it as a panel.
- **Static generator** (Rule 0019): the table above, in both directions.
- **`?course=`** (Rule 0020): three choices (a course below a path on another host, a relative
  one, a local http one), every card on every reachable page keeps the id, and the chosen document
  is the only one fetched. In the browser, a card click and a reload keep the demo course.
- **Sanitising** (Rule 0021): script in a note, a lab and a topic never reaches the page. Every
  `{@html}` of course content goes through `sanitize`, as upstream.
- **Browser** (11 Playwright tests): home → topic → lab → next step → back; a lab step opened cold
  by URL; the `?course=` card click and reload; pdf.js and Marp drawing; a unit's breadcrumb; a
  wall; computed styles from Paper and from a Tailwind utility only the components use. Every test
  runs offline and fails on a console error. The component tests run offline too: happy-dom was
  loading YouTube embeds and Iconify was fetching icons until both were stopped.
- **Mutations**, each made briefly and reverted, each caught: `readTopic` reading `loIndex`
  (7 tests fail); no `%2F` in ids; `Note` or `Lab` without `sanitize`; a card linking to its
  parent; `readLab` keeping the step segment; an import from primitives to navigation, navigation
  to components, a service to UI, platform to a service; the components folder dropped from
  `@source`. The last was not caught at first: the style checks read only hand-written CSS, so
  one now reads `sr-only`.
