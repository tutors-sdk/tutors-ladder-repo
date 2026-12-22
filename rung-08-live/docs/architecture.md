# Rung 8: architecture

Rung 8 answers one question: **what changes when the content, or the class, is live?** The three
kinds of learning object every earlier rung typed and left out now render: a quiz marked as it is
answered, a notebook laid out cell by cell, a whiteboard drawn in Excalidraw and saved while the
student draws. And the reader learns who else is here: a signed-in student who shares presence
appears in the lecturer's online list and in **Tutors Live**, a second application built from the
same packages as the reader and importing none of it. Pages reach Realtime only through a port: a
gateway that holds a rate budget, a channel ceiling and jittered rejoin, in front of a Supabase
adapter, an offline adapter and an in-memory adapter for the tests. You can run the reader as on
rung 7 (`pnpm dev`, `pnpm dev:signed-in`), Tutors Live beside it (`pnpm dev:live`), and prove it
with `pnpm check`. [the-ports.md](the-ports.md) follows the port, the adapters and the optimistic
updates through the code; this document is the map around it.

**What changed since [rung 7](../../rung-07-auth-and-data/docs/architecture.md)**

- A second application, `src/apps/live` (`@tutors/live`), and a layer rule,
  `apps-import-no-other-app`, that keeps it from importing the reader.
- Three new packages: `@tutors/quiz` (`course/quiz`, scoring), `@tutors/realtime`
  (`services/community/realtime`, the port and its gateway) and `@tutors/realtime-supabase`
  (`services/community/realtime-supabase`, the adapter). The quiz format itself moves into
  `@tutors/rules` (`course/rules/quiz`), so `tutors validate` reads a quiz exactly as the reader does.
- `@tutors/community` grows from the anonymous database client into presence, Live's feed and the
  server half of Live's publishing (`src/services/live-activity.server.ts`).
- Three reader routes, `/api/presence`, `/api/live/activity` and `/api/whiteboard`, and `PATCH` on
  `/api/me`; three reader pages, `quiz`, `notebook` and `whiteboard`.
- A third migration: five tables (`tutors-connect-latest`, `whiteboard_scenes` and Live's three
  budget tables) and three functions, with row-level security on each table.
- New components under `ui/components/src/content/` (`quiz/`, `notebook/`, `whiteboard/`) and the
  cards Tutors Live shows, under `ui/components/src/time/`.
- Rules 0044 to 0063 in `tests/bdd/features/{realtime,presence,dynamic,apps}.feature`, an in-memory
  adapter (`tests/support/memory-realtime.ts`) and a third Playwright project, `live`.
- The release kit of rungs 1 to 7, carried up to two apps: one version at the root, every package
  at `0.0.0`, and the reader and Live each built once and shipped as an archive, with one manifest
  naming both. Live shows the version in the same footer and answers its own `GET /version`. The
  Realtime messages the reader's server sends Live join the contract, read from `RealtimeMessages`
  in `@tutors/community` (`tools/release/realtime.ts`), and Live's routes join the reader's.
  release-please writes the version and the changelog from Conventional Commit titles, so
  `CHANGELOG.md` holds only its heading on `main` ([the-release.md](the-release.md)).

## System context

Who uses rung 8 and what it reaches. Supabase now carries Realtime as well as Postgres, but only
when a project is configured: there is no local broker, here or upstream.

```mermaid
C4Context
  title Rung 8: system context
  Boundary(students, "Students") {
    Person(student, "Student", "Reads, answers quizzes, draws; may share presence")
  }
  Boundary(lecturers, "Lecturers") {
    Person(lecturer, "Lecturer", "Locks topics; watches who is online in Tutors Live")
  }
  Boundary(authors, "Authors") {
    Person(author, "Course author", "Writes the course, now with quizzes, notebooks and whiteboards")
  }
  System_Boundary(ladder, "This rung") {
    System(tutors, "Tutors rung 8", "The tutors CLI, the reader with its server, and Tutors Live")
  }
  Boundary(outside, "Outside services") {
    System_Ext(host, "Course host", "Serves the published tutors.json, for example Netlify")
    System_Ext(github, "GitHub", "OAuth sign-in")
    System_Ext(supabase, "Supabase project", "Postgres with RLS, and Realtime broadcast")
  }
  Rel(student, tutors, "Reads, answers, draws")
  Rel(lecturer, tutors, "Locks, watches Live")
  Rel(author, tutors, "Builds with")
  Rel(author, host, "Publishes to")
  Rel(tutors, host, "Reads tutors.json")
  Rel(tutors, github, "Sign-in")
  Rel(tutors, supabase, "Stores data, broadcasts")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="3")
```

## Containers

Tutors Live is a separate SvelteKit app with no server routes and no session: everything it reads,
the public key may read. The reader's server is the only thing that publishes to Live, and only to
topics a Live tab is watching.

```mermaid
C4Container
  title Rung 8: containers
  Person(student, "Student or lecturer")
  Person(lecturer, "Lecturer")
  Boundary(readerb, "Reader") {
    Container(spa, "Reader in the browser", "SvelteKit client", "Pages, quiz, notebook, whiteboard; the Realtime gateway")
    Container(server, "Reader's server", "SvelteKit, Node adapter", "Session, authorization, presence, Live publishing, whiteboard saves")
  }
  Boundary(liveb, "Tutors Live") {
    Container(live, "Tutors Live", "SvelteKit app, @tutors/live", "Courses being read, and who is reading what")
  }
  Boundary(datab, "Data") {
    ContainerDb(db, "Database", "Postgres behind PostgREST", "Nine tables, RLS on each; Live's budget functions")
    System_Ext(realtime, "Supabase Realtime", "Broadcast channels; optional")
  }
  Boundary(courseb, "Course and sign-in") {
    Container(cli, "tutors CLI", "Node, @tutors/cli", "website, build and validate")
    System_Ext(host, "Course host", "tutors.json")
    System_Ext(github, "GitHub", "OAuth")
  }
  Rel(student, spa, "Uses")
  Rel(lecturer, live, "Watches")
  Rel(spa, server, "JSON to /api", "session cookie")
  Rel(server, db, "Writes, claims budget", "service key")
  Rel(spa, db, "Locks, catalogue, presence", "public key")
  Rel(live, db, "Presence, realtime_watch", "public key")
  Rel(server, realtime, "Publishes lo-event")
  Rel(live, realtime, "Subscribes", "gateway")
  Rel(server, host, "Reads educators")
  Rel(server, github, "OAuth")
  Rel(cli, host, "Output published there")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="2")
```

Locally, with `pnpm dev:signed-in`, the database is the mono-repo's persistence stub on :6173,
which acknowledges a socket's joins and delivers nothing; Live then falls back to the stored rows.
`pnpm check` puts PGlite and the in-memory adapter in their places.

## Components

The part this rung introduces: `services/community`, its port and adapters, and the two apps and
the server route that use them.

```mermaid
C4Component
  title Rung 8: community, the Realtime port and its adapters
  Boundary(apps, "Apps") {
    Container(reader, "Reader pages", "apps/reader", "Presence, online list")
    Container(liveapp, "Tutors Live pages", "apps/live", "Landing page, course page")
    Container(route, "POST /api/live/activity", "reader +server.ts", "requireUser, JSON only")
  }
  Container_Boundary(community, "services/community") {
    Component(presence, "presenceService", "presence.svelte.ts", "Reports a page; reads recent rows once a minute")
    Component(livesvc, "liveService", "live.svelte.ts, live-feed.ts", "Subscribes; reports itself as a watcher; falls back to stored rows")
    Component(gwsetup, "realtime", "realtime.ts", "Chooses the adapter: Supabase, or offline")
    Component(liveact, "receiveLiveActivity", "live-activity.server.ts", "Claims the budget, publishes to watched topics")
    Component(gateway, "Gateway", "@tutors/realtime", "Budget, ceiling, jittered rejoin, counts; offlineAdapter")
    Component(adapter, "supabaseRealtimeAdapter", "@tutors/realtime-supabase", "The only module that drives channels")
  }
  Boundary(outside, "Outside") {
    System_Ext(rt, "Supabase Realtime", "Broadcast")
    ContainerDb_Ext(db, "Database", "Postgres, RLS")
  }
  Rel(reader, presence, "sendLoEvent")
  Rel(liveapp, livesvc, "subscribes")
  Rel(livesvc, gwsetup, "subscribe")
  Rel(gwsetup, gateway, "createRealtimeGateway")
  Rel(gateway, adapter, "join, publish")
  Rel(route, liveact, "calls")
  Rel(liveact, adapter, "publish")
  Rel(liveact, db, "realtime_claim_live_publish")
  Rel(adapter, rt, "channels, httpSend")
  Rel(presence, db, "reads recent rows")
  UpdateRelStyle(liveact, db, $offsetX="50", $offsetY="-40")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

The port (`@tutors/realtime`) is two calls, `publish` and `join`; adapters translate calls and
statuses and hold no policy. Everything that should be true whichever broker it is lives in the
gateway, once. The server publishes through the adapter directly, because its budget is the daily
one the database keeps (`realtime_claim_live_publish`), not a browser tab's ten a second.

## The workspace and its rules

Twenty-eight packages. An arrow means "may import"; the rules come from `.dependency-cruiser.cjs`,
and are rung 7's with one addition and a wider reach.

```mermaid
flowchart TB
  subgraph apps["src/apps"]
    cli["cli"]
    reader["reader"]
    live["live"]
    reader x-.-x live
  end
  subgraph ui["src/ui"]
    components["ui-components"] --> navigation["ui-navigators"] --> primitives["ui-primitives"]
    primitives --> themes["themes"]
    navigation --> a11y["a11y"]
  end
  subgraph services["src/services"]
    course_svc["course"]
    data["data-api"]
    connect["connect"]
    idsk["identity-sveltekit"]
    community["community"] --> realtime_supabase["realtime-supabase"] --> realtime["realtime"]
    community --> realtime
  end
  subgraph platform["src/platform"]
    appconfig["app-config"]
    i18n["i18n"]
    identity["identity"]
    logger["logger"]
    privacy["privacy"]
    rbac["rbac"]
    runes["runes"]
    runtime["runtime"]
  end
  subgraph course["src/course"]
    gen["gen"] --> model["model"] --> types["types"]
    quiz["quiz"] --> rules["rules"] --> types
  end
  apps --> ui
  apps --> services
  ui --> services
  services --> platform
  platform --> course
  cli --> gen
```

The crossed link between `reader` and `live` is the new rule. What changed in the rules:

| Rule | What it forbids |
|---|---|
| `apps-import-no-other-app` (new) | an app importing another app. Live and the reader share packages, never each other's code |
| `browser-reaches-no-server-module` | now from both apps' pages, layouts and client hooks; the server-only set adds `services/community/src/services/*.server.ts`, so `live-activity.server.ts` cannot reach a bundle |
| `browser-packages-do-not-import-generator`, `browser-packages-use-no-node-builtin` | now cover `apps/live` and `course/quiz` |
| `database-client-in-two-places` | unchanged: `@supabase/*` only in `services/community` (which contains both realtime packages) and the reader's `lib/server` |

Every other rule stands as [rung 7](../../rung-07-auth-and-data/docs/architecture.md#the-workspace-and-its-rules)
left it. Two boundaries are checked by Rules rather than by dependency-cruiser: Rule 0062
(`apps.feature`) writes a Live page that imports a reader module, and one that imports the server's
Live code, and sees each rule fire; Rule 0063 searches `src/` for `.channel(` and finds it only in
the Supabase adapter, with the whiteboard editor's iframe recorded as the one exception.
`tests/architecture/packages.test.ts` holds the package surfaces and declared dependencies as before.

## How it works

### A student's page reaches the lecturer

```mermaid
sequenceDiagram
  autonumber
  participant B as Student's reader
  participant S as Reader's server
  participant D as Database
  participant RT as Supabase Realtime
  participant L as Tutors Live
  L->>D: rpc realtime_watch(topic) every minute (public key)
  B->>B: learningEvent: signed in, sharing, public course, new page
  B->>S: POST /api/presence (JSON)
  S->>S: requireUser, copy the accepted fields, take the user from the session
  S->>D: upsert tutors-connect-latest (service key)
  B->>S: POST /api/live/activity (JSON, keepalive)
  S->>D: rpc realtime_claim_live_publish(course)
  D-->>S: tier and watched topics, charged to the day
  S->>RT: publish lo-event to those topics only
  RT-->>L: lo-event through the gateway
  Note over L: no broker, or budget spent: read stored rows instead
```

Neither call is a broadcast from the browser: the server decides who the event is about (the
session's login, name and picture; only the mood comes from the browser) and where it goes. With
nobody watching, nothing is published. The reader's own online list does not listen to Realtime: it
reads the course's rows from the last five minutes once a minute, because a course channel would
send every page view to every student, a cost that grows with the square of the class (Rules 0051
to 0054).

### The gateway when a channel fails

```mermaid
sequenceDiagram
  autonumber
  participant P as Page
  participant G as Gateway
  participant A as Adapter
  P->>G: subscribe(topic, handlers)
  G->>A: join(topic)
  A-->>G: SUBSCRIBED
  G-->>P: state live
  A-->>G: CHANNEL_ERROR
  G->>A: leave
  G-->>P: state degraded, sends refused
  Note over G: wait a random share of 1, 2, 4 ... 30 s
  G->>A: join(topic) again
  A-->>G: SUBSCRIBED
  G-->>P: state live
  P->>G: close (last subscriber)
  G->>A: leave, then clear timers
```

At most ten broadcasts a second and three channels a tab; a fourth channel is refused and counted,
a second subscriber to a topic shares the first one's channel (Rules 0044 to 0049). The jitter
matters: when a broker restarts every tab loses its socket in the same second, and if they all
came back after exactly one second they would knock it over again. The in-memory adapter lets the
tests make a channel fail, stop confirming joins or deliver a message as if another client had sent
it, in front of the real gateway.

### A whiteboard save that fails

```mermaid
sequenceDiagram
  autonumber
  participant E as Excalidraw iframe
  participant W as WhiteboardViewer
  participant S as PUT /api/whiteboard
  participant D as whiteboard_scenes
  E->>W: postMessage: elements changed (same origin only)
  W->>W: wait 2 s after the last stroke
  W->>S: dataApi.saveWhiteboard (JSON, up to 4 MiB)
  S->>S: requireUser, check courseId, route and elements, and a known course for a shared board
  S->>D: upsert by room id (personal: the session's login)
  alt saved
    S-->>W: 204
  else refused or unreachable
    S-->>W: error
    W-->>E: keep the drawing and say it was not saved (Rule 0060)
  end
```

This is the second kind of optimistic update. A lock that fails is rolled back (rung 7's Rule 0036),
because a lecturer who thinks a topic is locked when it is not is worse off than one who is told. A
drawing that fails is kept, because rolling it back would throw the student's work away. A quiz
never asks: answers stay in the page and nothing is recorded, upstream or here.

## Data

The five new tables, from `operate/supabase/migrations/20261216000200_presence_whiteboards_and_live.sql`.
Rung 7's four are unchanged; see [rung 7's Data](../../rung-07-auth-and-data/docs/architecture.md#data). There are
no foreign keys; the dotted lines are what the functions and queries join on.

```mermaid
erDiagram
  latest["tutors-connect-latest"] {
    text course_id
    text student_id
    jsonb payload
    timestamptz received_at
  }
  scenes["whiteboard_scenes"] {
    text room_id PK
    jsonb elements
    jsonb app_state
    jsonb files
    timestamptz updated_at
  }
  settings["realtime_settings"] {
    boolean id PK
    bigint live_daily_budget
    numeric slow_at
    numeric pause_at
    int watcher_ttl_seconds
  }
  budget["realtime_budget"] {
    date day PK
    bigint sent
  }
  watchers["realtime_watchers"] {
    text topic PK
    text watcher PK
    timestamptz seen_at
  }
  settings ||..o{ budget : "tiers each day's spend"
  watchers }o..o{ latest : "topic is a course_id, or the platform feed"
```

| Table or function | anon (public key) | service_role (reader's server) |
|---|---|---|
| `tutors-connect-latest` | read | everything |
| `whiteboard_scenes`, `realtime_settings`, `realtime_budget`, `realtime_watchers` | nothing | everything |
| `realtime_watch(topic, watcher)` | execute | execute |
| `realtime_claim_live_publish(course_id)` | nothing | execute |
| `live_budget_tier(day)` | nothing | nothing (called by the two above) |

`authenticated` gets nothing, as on rung 7, and the migration ends by checking that no more access
remains than this. `tutors-connect-latest` holds one row per student per course (unique on the
pair); Live's budget is 120,000 messages a day, publishing only the course feed from 70% and nothing
from 90%. The course model and the port's types the new kinds use:

```mermaid
classDiagram
  class Lo {
    <<@tutors/model>>
    type: string
    id: string
    title: string
    route: string
    contentMd: string
  }
  class Notebook {
    type: "notebook"
    cells: NotebookCell[]
    kernelLanguage: string
    kernelName: string
  }
  class NotebookCell {
    cellType: markdown, code or raw
    source: string
    outputs: NotebookOutput[]
    executionCount: number | null
  }
  class Whiteboard {
    type: "whiteboard"
    excalidraw: string
    excalidrawFile: string
  }
  class ParsedQuiz {
    <<@tutors/rules/quiz>>
    title: string | null
    timeLimit: number | null
    questions: QuizQuestion[]
  }
  class QuizQuestion {
    id: string
    type: multiple-choice or true-false
    text: string
    options: string[]
    correctIndex: number
  }
  class QuizScore {
    <<@tutors/quiz>>
    correct: number
    total: number
    percentage: number
  }
  class RealtimeAdapter {
    <<interface, @tutors/realtime>>
    publish(topic, event, payload)
    join(topic, options, onMessage, onStatus) AdapterChannel
  }
  class RealtimeGateway {
    <<interface, @tutors/realtime>>
    publish(topic, event, payload) boolean
    subscribe(topic, handlers, options) Subscription
    counts()
    reset()
  }
  class LoRecord {
    <<@tutors/community>>
    courseId: string
    loRoute: string
    title: string
    type: string
    isPrivate: boolean
    user?: LoUser
  }
  Lo <|-- Notebook
  Lo <|-- Whiteboard
  Notebook *-- NotebookCell
  ParsedQuiz *-- QuizQuestion
  ParsedQuiz ..> QuizScore : scored by
  RealtimeGateway --> RealtimeAdapter : one
  RealtimeGateway ..> LoRecord : carries as payload
```

A quiz is a plain `Lo` whose markdown holds a quiz fence; `@tutors/rules/quiz` splits it
(`QuizContent`) and parses it, and `@tutors/quiz` re-exports those types and adds scoring.

## Design decisions

### 1. Realtime is a port, with the policy in a gateway in front of it

- **Decision:** pages reach Realtime only through `createRealtimeGateway`; adapters implement two
  calls, `publish` and `join`, and hold no policy.
- **Context:** presence, Live and the shared whiteboard all need Realtime, and its limits (a rate
  budget, a channel ceiling, backoff after a failure) are Tutors' rules, not a broker's.
- **Alternatives considered:** call supabase-js channels from each service; put the budget in the
  Supabase adapter.
- **Why:** what must be true whichever broker it is lives once, and the tests drive the real gateway
  through an in-memory adapter, so Rules 0044 to 0049 test the code a browser runs
  ([the-ports.md](the-ports.md)).
- **Consequences:** Rule 0063 keeps `.channel(` in one module. The whiteboard editor's iframe joins
  a shared board's channel itself, outside the gateway, lifted as upstream has it and recorded.
- **Revisited in:** not changed. [Rung 10](../../rung-10-target/docs/architecture.md) keeps the mono-repo's
  layer rule `realtime-contracts-self-contained`, which states the same boundary, in
  `.dependency-cruiser.upstream.cjs`.

### 2. The browser never broadcasts presence

- **Decision:** a learning event goes to two server routes; the server stores it and publishes it
  only to topics a Live tab has reported watching, within a daily budget the database keeps.
- **Context:** a broadcast from the browser would let a page claim to be anyone, and would cost
  messages whether or not anyone was watching.
- **Alternatives considered:** the browser publishing through the gateway; a course channel every
  reader listens on.
- **Why:** the server replaces the browser's idea of who the student is with the session's, and the
  claim (`realtime_claim_live_publish`) makes cost proportional to watchers. Lifted from upstream.
- **Consequences:** each request publishes at once; batching needs a long-lived server, which a
  Netlify function is not (from the comment in `live-activity.server.ts`).
- **Revisited in:** not in the ladder.

### 3. The reader's online list reads stored rows, a minute at a time

- **Decision:** `presenceService` reads the course's rows from the last five minutes once a minute
  with the public key, rather than listening to Realtime.
- **Context:** a course channel delivers every student's page view to every other student.
- **Alternatives considered:** a presence channel per course.
- **Why:** a read a minute grows with the class; a channel grows with its square. As upstream.
- **Consequences:** the list is up to a minute behind, and the public key may read
  `tutors-connect-latest`. Join and leave are proved through stored rows (Rules 0051, 0053, 0054).
- **Revisited in:** not in the ladder.

### 4. A second application, built from packages only

- **Decision:** Tutors Live is `src/apps/live`, with no server routes and no session, built from
  the shell, `@tutors/community` and the cards in `ui/components/src/time/`, and a rule forbids it
  to import the reader.
- **Context:** whether the package boundaries are real is shown by building a second app from them
  ([design/rung-8.md](../../docs/design/rung-8.md)).
- **Alternatives considered:** a Live page inside the reader.
- **Why:** anything both apps need must then live in a package below them both.
- **Consequences:** Live is deployed and run separately (`pnpm dev:live`, :5175), linked to the
  reader by `PUBLIC_READER_ORIGIN` and `PUBLIC_LIVE_ORIGIN`. The ladder gives Live the reader's
  five-minute window (`PRESENCE_WINDOW_MS`); upstream's Live never takes a student off.
- **Revisited in:** [rung 10](../../rung-10-target/docs/architecture.md), which adds three more apps.

### 5. Two answers to a failed optimistic update

- **Decision:** a lock that fails rolls back and says so; a whiteboard save that fails keeps the
  drawing and says so; a quiz records nothing, so it never disagrees.
- **Context:** an optimistic update shows the change first and must say something honest when the
  server does not agree.
- **Alternatives considered:** one rule for both, either always rolling back or never.
- **Why:** rolling back a drawing would throw the student's work away to make the screen agree with
  the server (from [the-ports.md](the-ports.md)).
- **Consequences:** Rules 0036 and 0060 prove the two halves; Rule 0061 says what happens without a
  session.
- **Revisited in:** not in the ladder.

### 6. The quiz format belongs to `course/rules`

- **Decision:** `@tutors/rules/quiz` parses and diagnoses a quiz; `@tutors/quiz` scores it.
- **Context:** the design put the whole quiz in `course/quiz`; upstream puts the format in
  `course/rules`.
- **Alternatives considered:** the design's single package.
- **Why:** `tutors validate` must read a quiz exactly as the reader shows it (V013 for a question the
  reader would drop, V014 for a setting it ignores).
- **Consequences:** `@tutors/quiz` depends on `@tutors/rules`; both are browser packages under the
  browser rules.
- **Revisited in:** not changed; rung 10 has the same split.

### 7. No local broker

- **Decision:** the ladder builds no Realtime broker. Without a Supabase project the reader and Live
  use `offlineAdapter`, and the browser tests follow the stored path.
- **Context:** the mono-repo has none either; the persistence stub acknowledges joins and delivers
  nothing.
- **Alternatives considered:** a small WebSocket broker for development.
- **Why:** inferred from the design: a broker of the ladder's own would be a teaching mock, which the
  ladder does not write.
- **Consequences:** two browsers see each other over Realtime only with a Supabase project; Live's
  join is proved through the in-memory adapter.
- **Revisited in:** no rung adds one.

## For contributors

Start with [the-ports.md](the-ports.md), then `src/services/community/realtime/src/index.ts` (the
port and gateway) and `src/services/community/src/services/`. For a route, start with rung 7's
[architecture](../../rung-07-auth-and-data/docs/architecture.md) and [the-server.md](the-server.md): the new routes
ask the same questions in the same order.

```bash
pnpm check          # types (reader, Live and root), layers, dead code, and every vitest test
pnpm test:e2e       # anonymous, signed-in and live projects in Chromium
pnpm dev:signed-in  # then pnpm dev:live with the variables in README.md
pnpm release:check  # pnpm check, then the version, changelog, licence, contract, environment, Realtime events and gates
pnpm release:pack   # the demo site, the schema, both servers and their manifest, into release-artefacts/
pnpm release:verify # the same browser tests against the servers started from the packed archives
```

| Boundary | Guarded by |
|---|---|
| The gateway's budget, backoff, ceiling, order and teardown | Rules 0044 to 0049 (`realtime.feature`), through `tests/support/memory-realtime.ts` |
| Offline when nothing is configured | Rule 0050 |
| Who appears, who leaves, what is on the channel | Rules 0051 to 0054 (`presence.feature`), `tests/security/routes.test.ts`, `tests/e2e/signed-in/live.spec.ts` |
| Quiz, notebook and whiteboard behaviour; sanitised HTML | Rules 0055 to 0061 (`dynamic.feature`), `tests/e2e/dynamic.spec.ts` |
| No app imports another; only the adapter drives channels | Rules 0062 and 0063 (`apps.feature`), `apps-import-no-other-app` |
| New tables, functions and grants | Rule 0039 (`data.feature`); Rule 0041 and `tools/scripts/checks/data-schema.ts` hold every table and function the code uses to a migration |
| A release: one version, the contract, both builds, the environment, the migrations, the Realtime messages | `tests/bdd/features/developer/release.feature`, Rules 0064 to 0074 and 0076 to 0084; `tests/unit/release*.test.ts` the parts of `tools/release/` |
| The messages the server sends are the ones the contract records | `tests/contract/realtime.test.ts` |
| Preferences the last release stored still load, the sharing choice included | Rule 0075, `tests/bdd/features/developer/upgrade.feature` |
| Only each app's `GET /version` answers the commit and the build date | Rule 0081, and `tests/e2e/version.spec.ts` against the archives |

Common mistakes the checks catch:

- calling `.channel(` or `supabase.channel` outside `realtime-supabase` (Rule 0063);
- importing from `src/apps/reader` in Live, or the reverse (`apps-import-no-other-app`);
- importing `@tutors/community/live-activity` from a page (`browser-reaches-no-server-module`);
- putting a field from the request into `tutors-connect-latest` without checking it, or taking the
  student's identity from the body: the route matrix sends both;
- calling a database function no migration defines, or with other arguments;
- removing or retyping a field of `LoRecord` or `LoUser` in a minor release (Rule 0083), or
  sending a Realtime event `RealtimeMessages` does not name (Rule 0084);
- a release pull request whose commit titles understate a change to the contract: release-please
  proposes the version, and `release:check` refuses it.

## Deliberately left out

- **Checks of the checks:** twenty new Rules, a gateway with timers and a second app, and nothing
  measuring whether the tests would notice a mistake. Rung 9 (in progress) adds mutation testing,
  fuzzing and coverage floors.
- **A local broker:** no rung adds one.
- **Running a notebook:** the ladder shows saved output; upstream runs Python with Pyodide from a
  CDN. No rung adds it.
- **Images on a whiteboard:** the server stores a scene's files as none; upstream's fix is an open
  pull request (#538), which [rung 10](../../rung-10-target/docs/architecture.md)'s refresh would bring.
- **The shared whiteboard inside the gateway:** the editor joins its channel itself, as upstream.
- **Some literals in English:** the quiz, notebook and whiteboard labels upstream writes as
  literals stay English; see [the-preferences.md](the-preferences.md).
- **The remaining apps, metrics and the deployment:** catalogue, validator and Tutors Time,
  `services/time`, `platform/metrics` and `operate/`. [Rung 10](../../rung-10-target/docs/architecture.md).
