# The routes at rung 5

Rung 4 drew a course's home page and stopped: every card was an `<article>`, and nothing
followed from it. This rung makes each card a link and gives the reader a page for every kind a
card can lead to. The code is the mono-repo reader's, lifted and trimmed; what is worth reading
here is the shape of a URL, how a URL finds its learning object again, and the one defect in the
format the reader has to live with to do it.

## A URL is a kind, a course and a path

```text
/course/localhost:4173                                         the course home
/topic/localhost:4173/topic-01                                 a topic
/lab/localhost:4173/topic-01/unit-1/book-a                     a lab, on its first step
/lab/localhost:4173/topic-01/unit-1/book-a/02                  the same lab, on step 02
/talk/localhost:4173%2Fdemo-course/unit-1/talk-1               a talk in a course served below a path
/wall/talk/localhost:4173                                      every talk in the course
```

The first segment picks the route, and with it the component that draws the page:

```text
src/apps/reader/src/routes/(course-reader)/
├─ course/[courseid]/                Composite
├─ topic/[courseid]/[...loid]/       Composite
├─ lab/[courseid]/[...loid]/         Context + Lab (or a talk, for a lab that is a PDF)
├─ note/[courseid]/[...loid]/        Context + Note
├─ tutorial/[courseid]/[...loid]/    Context + Note, and the PDF beside it if there is one
├─ talk/ · paneltalk/[courseid]/[...loid]/    Context + TalkClient (Marp or pdf.js)
├─ video/[courseid]/[...loid]/       Context + Video
└─ wall/[type]/[courseid]/           Wall
```

Nobody builds these URLs in the reader. The authoring side already writes one into every
learning object as `route`, with the host left as a `{{COURSEURL}}` hole, and the course service
fills the hole with the course id when it decorates the course. A card's `href` is the
learning object's `route`. That is all a card has to know.

## The whole path is the key

The way back from a URL to a learning object is the mono-repo's, unchanged: the route's `load`
hands `url.pathname` to the course service, and the service looks it up in an index the
decoration step built.

```ts
const lo = course.loIndex.get(url.pathname);      // readLo: notes, talks, videos, tutorials
const topic = course.topicIndex.get(url.pathname); // readTopic: topics only
```

A lab strips its last segment first, unless that segment is the lab's own folder (`book-…`),
and uses the segment it stripped to choose the step.

## The defect, and how the reader lives with it

Rung 4 measured that `lo.route` is not unique (`tests/unit/route-measurement.test.ts`). A unit
writes no path segment of its own, so it is given its topic's route; three units at the demo
course's root are given the course's. `loIndex` is a `Map` keyed by route, and a `Map` keeps
the last writer, so a lookup by a topic's route can find one of its units instead.

The reader never asks `loIndex` for a topic. Topics have an index of their own, as upstream, so
the shared route always finds the page the unit sits on. A unit has no page: it is drawn as a
panel on the page that holds it. The only links to a unit's route are breadcrumbs, and a
breadcrumb to a unit opens its topic (or the course home, for a unit at the root, because a
route that finds no topic falls back to the course).

This is settled by a test rather than an argument. Rule 0018 opens the route of every unit and
side unit in both fixtures and checks that the object which comes back is the page holding it,
and that the page draws the unit. Make `readTopic` read `loIndex` and seven tests fail.

Nothing is fixed in the format. Changing `route` would change the published contract, every
generated site's URLs and every deep link into the real reader.

## The course id is the course's address

Rung 4 named the course in the query string: `/?course=https://…/tutors.json`. A query string
does not survive a link to another page, so it could not survive navigation.

The mono-repo has no `?course=` at all. Its course id *is* the address: `reference-course` means
`reference-course.netlify.app`, `courses.example` means that host, and a local host or an IPv4
address is fetched over `http://`. Every route carries the id, so every link the course writes
carries it too.

So the reader's front door (`routes/+page.ts`) keeps rung 4's parameter and turns it into an id:
it resolves `?course=` against the page (the default is `/tutors.json`, the fixture beside the
reader), loads the course, and redirects to the course's own route. From there the course
travels in the path. Rule 0020 opens three choices that way and follows every card on every
page they lead to; every link keeps the id, and the only document ever fetched is the one chosen.

One ladder change makes that work for a course served below a path. Upstream, an id of
`localhost:4173/demo-course` would be two URL segments and match no route. The ladder's
`determineCourseUrl` writes the slash as `%2F`, so the id stays one segment; SvelteKit decodes
the parameter, which gives the service back the address it started from. The reader's own copy
of the demo course is served at `/demo-course/`, so the browser tests exercise this on every run.

## Three layers of components, and the state between them

```text
src/ui/
├─ primitives/     Icon · Image · ErrorPage · TutorsIcon · sanitize
├─ navigation/     TutorsShell · MainNavigator · SecondaryNavigator · Breadcrumbs · Footer
└─ components/src/
   ├─ content/     Note · Video · Podcast · lab/ · talk/
   ├─ layout/      Card · Cards · Panels · Units · Wall
   └─ structure/   Composite · Context
src/platform/runes/   currentCourse · currentLo · currentLabStepIndex · courseProtocol
```

Imports point one way: components may use navigation and primitives, navigation may use
primitives, and nothing in `ui/` is imported by a service or by `platform/`. dependency-cruiser
enforces each arrow. It could not on rung 4: the workspace packages are reached through their
`exports` maps, and without `exportsFields` and `conditionNames` the cruiser left every subpath
import unresolved, so a rule about where one points could never fire. Rung 5 sets both, and adds
a rule that an unresolvable `@tutors/` import is itself an error.

The shell and the breadcrumbs need to know which course and which page they are on, and they
are nowhere near the route that loaded it. Upstream that is `@tutors/runes`: a few `$state`
values in a `.svelte.ts` module, set by the course service as it reads. It is the first
`platform/` package on the ladder, five rungs earlier than the plan said, because the navigation
needs it now.

## Course HTML is somebody else's HTML

Notes, lab steps and summaries reach the page through `{@html}`, inside the reader's origin.
Every one of them goes through the lifted `sanitize` (DOMPurify, with the mono-repo's iframe
host allow-list), as upstream. Marp slides are sanitised a section at a time, because DOMPurify
drops HTML inside SVG's `foreignObject`; Marp's own stylesheet comes out of Marp's CSS parser,
which dropped a `</style>` written into an author's `style` directive when tried. Rule 0021
builds a course with script in its note, lab and topic and checks that none of it reaches the
page, and that the text around it does.

The plan had the sanitiser arriving at rung 7, with content from other people. It arrives here
because `Note` and `Lab` arrive here, and they are not lifted without it.

## What following every card found

The coverage Rule (0017) draws every page, follows every card it finds, and checks that the
object which comes back is the very one the card was drawn for: object identity, not a matching
title. Anything without a page of its own has to be on a written list.

| | learning objects | pages drawn | cards followed in the reader | cards leading out |
|---|---|---|---|---|
| `minimal-course` | 11 | 3 | 6 | 3 |
| `demo-course` | 27 | 6 | 14 | 3 |

The walk found four things the rung before could not have seen:

- **A course without `properties.yaml` showed no cards.** Upstream `Cards.svelte` reads
  `properties.ignorepin` unguarded; the throw in `onMount` stopped it marking itself loaded. The
  fix is one `?.`, marked as a ladder change.
- **A `github` card's link is the `githubid` file as written.** In the fixture that is a bare
  repository id, which a browser resolves against the current page. Upstream and the static
  site behave the same; a full URL in `githubid` works. It is on the written list, with that
  reason.
- **The demo course had no panel talk, panel note or podcast.** They are added to
  `side-unit/topic-03`, each with a picture, because the static generator writes an empty
  `<img src>` for a learning object with none. The route measurement moves to 28 pages and 22
  distinct routes.
- **happy-dom reaches the network.** Drawing a topic with a video made the component tests load
  YouTube, and Iconify fetched every card icon from api.iconify.design. The component environment
  now loads no iframe, script or stylesheet, and answers any request for another machine with an
  empty 404, so `pnpm check` needs no network.

Rule 0019 compares the reader with the static site. Every page the reader's cards open is also a
static page. The static site has four more in the demo course and none in the minimal one: the
three units at the course root, which the reader draws on the course home, and the panel note,
which the reader draws in place on its topic.

## Deliberately crude, and which rung fixes it

**No view of the whole course.** There is no course tree, no search and no calendar. The wall
routes work, but nothing links to them. A lab's step list is a disclosure above the step at every
width, because upstream it moves into the course navigation column on a wide screen and that
column does not exist yet. Rung 6 brought the column, the tree, search and the calendar; the walls
are linked from the search page, which is where upstream links them, and the step list moved
into the column (`docs/the-preferences.md`).

**Everyone gets the same appearance, in English.** One theme (`data-theme="cerberus"`), one code
style, the reading width fixed, every label a plain English string where upstream calls `t()`.
The card icons come from a small table in `Icon.svelte`, and the type colours from a table in
`Card.svelte`, where upstream asks the theme service. Rung 6 brought themes, preferences and
`platform/i18n`, and the tables moved into `@tutors/themes`.

**"My courses" is the front door.** Upstream it lists the courses a signed-in student has
visited. Here it opens the default course, so it leaves a course chosen with `?course=`. Rung 7
brought the account the list needs, and the server that keeps it, and kept this door.

**An id carries no protocol.** A course chosen as `?course=http://courses.example/…` is fetched
over http by the front door, but a deep link to it, opened cold, asks for https, because only a
local host or an IP address is taken to mean http. Upstream behaves the same and courses are
published over https; no rung changes it.

**Hidden is the only rule about who sees what.** Upstream a lecturer can lock a learning object
and the reader asks `rbacService` before drawing it; without locks that question reduces to the
author's `hide`, and that is what the reader asks. Rung 7 brought locks, roles and the account
they belong to; see `docs/the-server.md`.

**Quiz, notebook and whiteboard had no route.** Until rung 8 the fixtures carried none and the
reader had no page for them, so a card for one would have led nowhere. Rung 8 brought them, with
the state they need: `/quiz/…`, `/notebook/…` and `/whiteboard/…` are reader pages like the rest,
and the minimal course holds one of each (docs/the-ports.md).

**Adobe's PDF viewer is gone.** Upstream offers it as the default talk viewer; it needs a client
id and a script from Adobe's site, so the ladder draws every PDF with pdf.js. It returns with
the full application configuration at rung 10.
