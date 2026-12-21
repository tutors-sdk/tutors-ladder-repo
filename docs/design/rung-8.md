# Rung 8 design: live and dynamic learning objects

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** what changes when the content, or the class, is live? **Adds:** a port with
adapters, optimistic updates, a second application.

```text
rung-08-live/src/
├─ apps/
│  ├─ live/                                    who is reading what, now
│  └─ reader/…/quiz · notebook · whiteboard/   + api/presence · api/live/activity · api/whiteboard
├─ course/quiz/                                parsing and scoring
├─ services/community/                         presence · realtime/ (port) · realtime-supabase/ (adapter)
└─ ui/components/src/
   ├─ content/quiz · notebook · whiteboard/
   └─ time/                                    only the cards the live app shows
```

- The three kinds deferred since rung 1 now render, so L5's "held for rung 8" list becomes empty.
- `apps/live` proves the package boundaries: a second app built from the same parts, never
  importing the first.
- **Known limit:** the mono-repo has no local realtime broker. Without Supabase the app uses the
  existing `offlineAdapter`; seeing two browsers interact needs a Supabase project. Tests drive the
  real gateway through an in-memory adapter.

**Proof**

- The gateway is tested for ordering, rate budget, reconnection and refused topics.
- A failed optimistic update rolls back.
- A layer rule forbids app-to-app imports.

**Leaves open:** many checks now guard the code, and nothing guards the checks.

## As built

Built as designed: the three kinds render, presence reaches the lecturer's online list and Tutors
Live, and Realtime is a port with a budgeted gateway and three adapters. The requirements are Rules
0044 to 0063 in `rung-08-live/tests/bdd/features/{realtime,presence,dynamic,apps}.feature`, the new
routes are in `tests/security/routes.test.ts`, and `rung-08-live/docs/the-ports.md` follows the port and
the optimistic updates through the code. Deviations, each recorded where it is made:

**From the design**

- The quiz format lives in `course/rules/quiz`, where upstream puts it, because `tutors validate`
  must read a quiz exactly as the reader does (V013, V014); `course/quiz` holds scoring.
- The static site still writes no page for the three kinds, as upstream's does not; its cards for
  them link to pages it never writes. The route-coverage exceptions are empty: Rule 0019 now names
  the three as the reader's alone and checks the site's cards for them.
- The reader's online list reads stored rows, a minute at a time, rather than listening to
  Realtime, as upstream's does. Its join and leave are proved through stored rows; Tutors Live's
  through the in-memory adapter.
- A failed optimistic update is proved twice: a lock change rolls back and says so (Rule 0036, from
  rung 7), and a whiteboard save that fails keeps the drawing and says so (Rule 0060), because
  rolling back a drawing would throw the student's work away.
- The browser tests run Tutors Live built, on port 4175, beside the signed-in reader. The stub is
  not a broker, so Live reads stored activity there; the test gives the reader's `tutors.json` the
  cross-origin header Netlify would send. Excalidraw's two iframe pages are stood in for, as the real
  ones load Excalidraw from a CDN.
- Two of rung 7's browser tests changed: `home.spec.ts` counts three topic cards, as the fixture
  gained a topic; `locks.spec.ts` waits for the Unlock button rather than for an idle network,
  which Chromium never reports to Playwright once a page has sent a keepalive request
  (`/api/live/activity`).
- Tutors Live's journey runs as its own Playwright project after the signed-in one, as both reset
  the one persistence stub.
- `PRIVATE_API_ALLOWED_ORIGINS` is not lifted: upstream it serves only `/api/time`, which is rung 10's.
- Rule 0039's wording changed: the public key may now read the latest shared activity and call
  `realtime_watch`, and nothing else new.
- The packages that changed are at version 8.0.0; `reports/api-surface.md` is regenerated.

**From the mono-repo**

- Tutors Live takes a student off "online now" after five minutes without activity, the reader's
  window. Upstream's Live adds students and never removes them.
- A whiteboard page has a level-1 heading, the learning object's title; axe found none.
- "View Online" and its count are separated by a space, so the visible label is part of the
  accessible name (axe, WCAG 2.5.3).
- The data-schema check now also holds every database function the code calls to a migration, with
  the arguments it passes.
- Lifted as upstream, and recorded: the whiteboard editor joins a shared board's Realtime channel
  itself, outside the gateway (Rule 0063); a whiteboard's images are not saved, upstream's open
  pull request #538; a notebook's exercises do not run, where upstream runs Python with Pyodide
  from a CDN, so the tour's claim that they run in the browser is not true here; the quiz, notebook
  and whiteboard draw some English literals, where keys existed `t()` is used.
- Tutors Live's course cards show no image for a course served from `localhost`, because the
  server accepts only https image addresses, as upstream.
