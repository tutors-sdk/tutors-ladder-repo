---
icon:
  type: mdi:information-outline
  color: "#00979b"
---

# What rung 8 adds

Rung 8 answers one question: what changes when the content, or the class, is live? It adds three
things to rung 7, and one boundary that holds them together.

## The three kinds every earlier rung left out

Since rung 1 the course format has known about quizzes, notebooks and whiteboards, typed them and
drawn nothing for them. Rung 8 renders all three in the reader.

- **A quiz** is marked as it is answered. Its format belongs to `src/course/rules/quiz/`, because
  `tutors validate` must read a quiz exactly as the reader shows it: V013 reports a question the
  reader would drop, V014 a setting it ignores. Scoring is in `src/course/quiz/`.
- **A notebook** is laid out cell by cell from the `.ipynb` the builder wrote into `tutors.json`.
  Nothing runs; saved output is shown on request.
- **A whiteboard** is drawn in Excalidraw, in an iframe, and saved two seconds after the last
  stroke through `PUT /api/whiteboard`.

The components are in `src/ui/components/src/content/` (`quiz/`, `notebook/`, `whiteboard/`), and
the pages in `src/apps/reader/src/routes/(course-reader)/`. Topic 3 of the minimal fixture course,
`tests/fixtures/minimal-course/topic-03/`, holds one of each.

## Presence

A signed-in student who shares presence reports each page they open. The browser does not
broadcast. It makes two calls to the reader's server: `POST /api/presence` stores the page as the
student's row, and `POST /api/live/activity` asks the server to publish it, but only to topics a
Tutors Live tab has said it is watching, within a daily budget the database keeps. The reader's
online list reads the stored rows from the last five minutes, once a minute. The code is in
`src/services/community/src/services/presence.svelte.ts` and `live-activity.server.ts`.

## Tutors Live, a second application

`src/apps/live/` is Tutors Live: every course being read, every student reading, and a page per
course of who is online now. It is built from the packages the reader is built from (the shell,
`@tutors/community`, the cards in `src/ui/components/src/time/`) and imports nothing of the reader.
A layer rule, `apps-import-no-other-app` in `.dependency-cruiser.cjs`, says so, and Rule 0062 writes
a Live page that breaks it to see the rule fire.

## The Realtime port

Pages never talk to a Realtime broker. They talk to `@tutors/realtime`
(`src/services/community/realtime/src/index.ts`), whose adapter interface has two calls, `publish`
and `join`. In front of it, `createRealtimeGateway` holds the rules that should be true whichever
broker it is: at most 10 broadcasts a second per tab, at most 3 channels a tab, and a jittered
rejoin after a failure, waiting up to 1, 2, 4 and so on to 30 seconds. Behind it are three adapters:

| Adapter | Where | Used when |
|---|---|---|
| Supabase | `src/services/community/realtime-supabase/src/index.ts` | a Supabase project is configured |
| Offline | `offlineAdapter`, in the port | nothing is configured, or the reader is anonymous |
| In memory | `tests/support/memory-realtime.ts` | the tests |

## How the rung states it

The requirements are twenty Rules, 0044 to 0063, in `tests/bdd/features/realtime.feature`,
`presence.feature`, `dynamic.feature` and `apps.feature`. The new server routes are in
`tests/security/routes.test.ts` and the new tables in `data.feature`. The walk through the code is
`docs/the-ports.md`; the C4 diagrams and design decisions are in `docs/architecture.md`.
