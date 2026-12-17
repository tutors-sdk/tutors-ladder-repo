# Ports, adapters and optimistic updates

Rung 7 gave the reader a server, and every change it made was one a person asked for and waited
on: a lecturer clicks a lock, the server writes it, the page shows it. Rung 8 is about what is
live. A student opens a page and, a moment later, a lecturer watching Tutors Live sees them there. A
quiz is marked as it is answered. A whiteboard keeps its drawing while the student goes on drawing.

Two ideas carry that, and this document follows each through the code.

- **A port with adapters.** Tutors does not talk to a Realtime broker. It talks to a small
  interface of its own, and an adapter translates for one broker. Everything that should be true
  whichever broker it is (the budget, the backoff, the counting) lives in front of the port, once.
- **Optimistic updates.** The page shows a change before the server has agreed to it, and has to
  say something honest when the server does not agree.

The requirements are Rules 0044 to 0063, in `tests/bdd/features/{realtime,presence,dynamic,apps}.feature`,
with the new routes in `tests/security/routes.test.ts` and the new tables and functions in
`data.feature`.

## 1. The port

`src/services/community/realtime/` (`@tutors/realtime`) is the port. Its whole surface is:

```ts
interface RealtimeAdapter {
  publish(topic, event, payload): Promise<void>;          // send without joining
  join(topic, options, onMessage, onStatus): Channel;      // listen, and send on what you joined
}
createRealtimeGateway({ adapter, budget?, onError? }): RealtimeGateway
```

A topic is a name Tutors makes (`topics.courseActivity(id)` is the course id;
`topics.platformActivity()` is `tutors-all-course-access`), never a string a page invents. The
gateway is what pages use, and it is where the rules are:

| Rule | What the gateway does | Proved by |
|---|---|---|
| A budget | at most 10 broadcasts a second per tab, publishes and sends together; the rest are dropped and counted | Rule 0044 |
| Jittered backoff | a channel that errors or times out is left, and rejoined after a random share of 1, 2, 4 … up to 30 seconds | Rule 0045 |
| Degraded, not lying | while it waits to rejoin, the subscription says `degraded` and a send is refused | Rule 0046 |
| A ceiling | at most 3 channels a tab; a fourth is refused and counted; a second subscriber to a topic shares its channel | Rule 0047 |
| Order and counts | messages reach subscribers in the order the broker delivers them; sent and received are counted per topic | Rule 0048 |
| Teardown | closing the last subscriber leaves the channel; leaving altogether clears every timer and listener | Rule 0049 |

The jitter matters more than it looks. When a broker restarts, every tab loses its socket in the
same second; if they all come back after exactly one second, they knock it over again.

## 2. Three adapters

**Supabase** (`src/services/community/realtime-supabase/`, `@tutors/realtime-supabase`) is the
only module that drives Supabase Realtime channels: `publish` is `httpSend` (a REST call, no
socket), `join` is a channel with a broadcast listener. It also gives supabase-js the gateway's
budget, so the client's own rate cap and reconnect timing match (`realtimeClientOptions`). Rule
0063 holds the boundary: a search of `src/` finds `.channel(` in this adapter and nowhere else.

**Offline** (`offlineAdapter`, in the port) sends nothing and joins nothing. It is what
`src/services/community/src/services/realtime.ts` chooses when there is no Supabase project, or the
reader runs anonymous, so presence and Live quietly do nothing instead of failing (Rule 0050).

**In memory** (`tests/support/memory-realtime.ts`) is for the tests. It delivers what is published
to the channels joined to the topic, and lets a test make a channel fail, stop confirming joins or
deliver a message as if another client had sent it. The gateway in front of it is the real one, so
Rules 0044 to 0049 test the code that runs in a browser, not a copy of it.

**There is no local broker.** The ladder does not build one, and neither does the mono-repo. With
`pnpm dev:signed-in` the persistence stub acknowledges a socket's joins and delivers nothing; two
real browsers see each other over Realtime only through a Supabase project (set
`PUBLIC_SUPABASE_URL` and the keys in `.env.example`). What runs locally, end to end, is the stored
path described next, and the browser tests drive that.

## 3. Presence: who appears, and how

A student who is signed in and shares presence reports each page they open. `@tutors/connect`
decides whether to (`learningEvent`): not while a navigation is in flight, not for a repeat of the
same page, not when sharing is off, and not in a private course. `@tutors/community`'s
`presenceService.sendLoEvent` then makes two calls, and **neither is a broadcast from the browser**:

1. `POST /api/presence` stores the page as the student's row in `tutors-connect-latest`, one row
   per student per course.
2. `POST /api/live/activity` asks the reader's server to publish it to Tutors Live. The server asks
   the database (`realtime_claim_live_publish`) which topics a Live tab is watching, charges them
   to the day's budget, and publishes only to those. With nobody watching, nothing is sent.

**Who appears.** Only a signed-in student who shares presence. Sharing is on until the student
turns it off, with the toggle in the profile menu, and the choice is kept in that browser; the
server records "offline" for them too (`PATCH /api/me`). This is upstream's default and the ladder
keeps it; see the last section. A student who turns it off is not reported from the next page on
(Rule 0052, and `tests/e2e/signed-in/live.spec.ts`).

**What is on the channel.** The learning object (its title, route, type, image or icon), the course
(id, title, address, whether it is private), and the student's login, name, picture and mood. No
email, and nothing else: both routes copy the fields they accept one by one, and the server replaces
the browser's idea of who the student is with the session's (`tests/security/routes.test.ts`).
This is what upstream sends; the ladder sends no more.

**Reading it back.** The reader's online list does not listen to Realtime at all. Once a minute it
reads the rows of the course from the last five minutes with the public key (row-level security
lets the public key read that one table of the three new ones). A course channel would deliver
every student's page view to every other student, a cost that grows with the square of the class;
a read a minute grows with the class. Tutors Live listens on Realtime through the gateway, and
reports itself as a watcher every minute (`realtime_watch`); when that report fails, or the day's
budget is spent, it reads the stored rows instead.

**Leaving.** A student leaves the reader's list when their row is more than five minutes old.
Upstream's Live adds a student and never takes one off; the ladder gives Live the reader's five
minutes too (`PRESENCE_WINDOW_MS` in `presence.svelte.ts`), so "online now" means the same in both
applications (Rules 0051, 0053 and 0054).

## 4. A second application

`src/apps/live` is Tutors Live, lifted from the mono-repo: a landing page of every course being
read and every student reading, grouped by course, and a page per course with who is online now and
each student's latest learning object by day, week, month and year. It is built from the packages
the reader is built from (the shell and navigation, `@tutors/community`, the cards in
`ui/components/src/time/`) and imports nothing of the reader's. A layer rule says so
(`apps-import-no-other-app` in `.dependency-cruiser.cjs`), and Rule 0062 writes a Live page that
imports a reader module, and one that imports the server's Live code, and sees each rule fire.

Live has no server routes of its own and needs no session: what it reads, the public key may read.
`pnpm dev:live` serves it on :5175; set `PUBLIC_LIVE_ORIGIN` and `PUBLIC_READER_ORIGIN` so the two
link to each other.

## 5. Optimistic updates

An optimistic update shows the change first and asks the server second. The interesting part is
what happens when the server says no, and rung 8 has three answers.

**Roll back and say so: a lock.** Educator Control (rung 7) marks a topic locked at once
(`toggleContentLock` in `src/platform/rbac/src/rbac-service.svelte.ts`). If the server does not
save it, the lock is put back as it was and a toast says "Lock change not saved". Rule 0036 proves
it; a lecturer who thinks a topic is locked when it is not is worse off than one who is told.

**Keep it and say so: a whiteboard.** The editor shows every stroke at once, and two seconds after
the last one the page saves the drawing (`PUT /api/whiteboard`). If the save fails, the drawing is
*not* rolled back: the student's work is still in the editor, and the page says "Changes could not
be saved. Keep this whiteboard open and export your work." Rolling back would throw work away to
make the screen agree with the server. Rule 0060 proves it; Rule 0059 saves, reloads and gets the
drawing back. Without a session nothing is saved, and the page says that instead (Rule 0061).

**Never ask: a quiz.** Answers are held in the page and nothing is recorded, upstream or here, so
there is nothing to disagree about. Leaving the page asks first if there are unsaved answers.

Presence is optimistic in a quieter way: a student's own entry in the online list moves as they
navigate, ahead of the stored row that other students read.

## 6. The three kinds

- **Quiz.** The format belongs to `@tutors/rules/quiz`, because `tutors validate` must read a quiz
  exactly as the reader shows it (V013 for a question the reader would drop, V014 for a setting it
  ignores). `@tutors/quiz` adds scoring. Each option is a native radio button in a group named by
  its question, so the keyboard works as it does anywhere; the browser test answers with it alone.
- **Notebook.** The cells are laid out from the `.ipynb` the builder wrote into `tutors.json`:
  markdown rendered, code highlighted, saved output shown on request, an exercise shown as its code,
  a solution hidden until asked for. **Nothing runs.** Upstream runs an exercise's Python in the
  page with Pyodide from a CDN; the ladder draws the exercise as code instead.
- **Whiteboard.** Excalidraw runs in an iframe (`static/excalidraw-viewer.html` and
  `excalidraw-editor.html`, copied from upstream), and the page and the iframe talk by messages,
  same origin only. A student's own copy is saved per login; the shared board is one per learning
  object.

All quiz and notebook HTML goes through the same sanitiser as every other page, and Rule 0058
feeds both a script, an event handler and a frame to make sure.

## Trying it

```bash
pnpm dev:signed-in        # the reader on :5173, signed in, with the persistence stub on :6173

# in a second terminal: Tutors Live on :5175, reading the same stub (which checks no key)
PUBLIC_ANON_MODE=FALSE PUBLIC_SUPABASE_URL=http://localhost:6173 \
PUBLIC_SUPABASE_ANON_KEY=stand-in PUBLIC_READER_ORIGIN=http://localhost:5173 pnpm dev:live
```

Sign in as `student`, open a few pages of the minimal course, then open Live. Open topic 3 for the
quiz, the notebook and the whiteboard.

## Deliberately crude, and which rung fixes it

**No local broker.** Realtime between two browsers needs a Supabase project. Locally, Live falls
back to stored activity, which is a minute behind. No rung adds a broker; upstream has none.

**Sharing is on until it is turned off.** As upstream: a student who signs in appears in the online
list and in Live until they find the toggle. The choice lives in one browser. No rung changes the
default; it is a product decision, not a code one.

**Images on a whiteboard are lost.** The editor posts only a drawing's elements, and the server
stores its files as none, so an image pasted onto a board is gone on reload. Upstream's fix is an
open pull request (#538); when it is merged, rung 10's lift brings it.

**The shared whiteboard goes round the gateway.** Upstream's editor collaborates on a shared board
by joining a Supabase channel itself, inside the iframe, so shared drawing has no budget or backoff
of Tutors' own (Rule 0063 records the exception). Rung 10 lifts the editor as upstream has it.

**A notebook cannot run.** The ladder shows saved output only; running code in the page is left to
upstream. No rung adds it.

**Some of the new pages are English in every language.** Upstream writes the quiz's, the
notebook's and the whiteboard's labels as literals; see docs/the-preferences.md.

**Nobody checks the checks.** Rung 8 adds twenty Rules, a gateway with timers and a second
application. Rung 9, which has this same `src/`, mutates the code to see which tests notice,
fuzzes the parsers and holds the suite to coverage floors; see docs/the-assurance.md.
