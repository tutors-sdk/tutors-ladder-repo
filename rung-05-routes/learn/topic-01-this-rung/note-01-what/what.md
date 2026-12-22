---
icon:
  type: mdi:routes
  color: "#53a878"
---

# What rung 5 adds

Rung 4 drew a course's home page and stopped there: every card was a dead end. Rung 5 makes every card a link and gives the reader a page for each kind of learning object a card can lead to.

## A typed route for each kind of page

The reader is a SvelteKit application in `src/apps/reader/`. Rung 5 adds nine route folders under `src/apps/reader/src/routes/(course-reader)/`:

```text
course/[courseid]/               the course home
topic/[courseid]/[...loid]/      a topic
lab/[courseid]/[...loid]/        a lab, one step at a time
note/[courseid]/[...loid]/       a note
tutorial/[courseid]/[...loid]/   a note with a PDF beside it
talk/[courseid]/[...loid]/       slides, drawn with Marp or pdf.js
paneltalk/[courseid]/[...loid]/  a talk drawn as a panel
video/[courseid]/[...loid]/      a video
wall/[type]/[courseid]/          every object of one kind in the course
```

So a URL has three parts: the kind of page, the course, and the path to the learning object, for example `/note/localhost:4173/topic-01/unit-2/note-1`. The first segment chooses the route, and the route chooses the component that draws the page.

Nobody builds these URLs in the reader. The authoring side already writes a `route` into every learning object, with the course's address left as a placeholder, and the course service fills the placeholder in when it loads the course. A card's link is the learning object's `route`, and that is all a card needs to know.

## The course service finds the page again

Each route has a `+page.ts` whose `load` function hands the whole URL path to the course service (`src/services/course/`). The service grows on this rung from two methods to the mono-repo's set: `readCourse`, `readTopic`, `readLab`, `readLo` and `readWall`. They look the path up in indexes built when the course is loaded: `loIndex` for most objects, `topicIndex` for topics alone.

## Three layers of components

The UI is lifted from the mono-repo at its real names and split into three packages whose imports point one way:

```text
src/ui/components/src/   content/ · layout/ · structure/   Note, Lab, Card, Composite, ...
src/ui/navigation/src/   shell, top bar, breadcrumbs, footer
src/ui/primitives/src/   Icon, Image, ErrorPage, sanitize
```

Components may use navigation and primitives; navigation may use primitives; nothing under `services/` or `platform/` imports any of them. dependency-cruiser enforces each arrow from `.dependency-cruiser.cjs`.

## The first platform package

`src/platform/runes/` holds four pieces of shared page state as Svelte 5 runes: the current course, the current learning object, the current lab step and the course protocol. The shell and the breadcrumbs read them without the route having to pass them down. It arrives here, five rungs earlier than the original plan, because the navigation needs it now.

## The course in every link

Rung 4 chose a course with `?course=` in the query string. Rung 5 keeps that as the front door (`src/apps/reader/src/routes/+page.ts`), but the door loads the course and redirects to the course's own URL. From then on the course id is in the path of every link.

## New requirements

Rules 0017 to 0021 in `tests/bdd/features/navigation.feature` state what the rung owes: every card opens its own learning object, a unit's route opens the page that holds it, the reader offers every page the static site writes except those it draws in place, a chosen course is kept on every page, and script in course content never reaches the page.
