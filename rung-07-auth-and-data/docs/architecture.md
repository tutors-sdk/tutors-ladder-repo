# Rung 7: architecture

Rung 7 gives the reader a server, an account and a database, and one feature that needs all
three: **a lecturer locks a topic, and students stop seeing it.** A reader signs in with GitHub
through Better Auth; the reader's own server (SvelteKit's Node adapter) keeps the session, decides
from the course's published `educators` list who may lock its content, and writes the lock with a
key only it holds; Postgres keeps the lock behind row-level security, and every student's reader
reads it with the public key and leaves the topic out. You can run it anonymously with `pnpm dev`,
signed in with `pnpm dev:signed-in` (a stand-in GitHub and an in-memory database, nothing to set
up), against a real Postgres with `pnpm db:up`, and prove all of it with `pnpm check`, which needs
no Docker and no network. [the-server.md](the-server.md) follows one lock from the click to the
policy; this document is the map around it.

**What changed since [rung 6](../../rung-06-reader-features/docs/architecture.md)**

- The reader is no longer only files a browser runs: it has a server, with `hooks.server.ts`, the
  identity handle and six server routes (`/actor`, `/api/me`, `/api/profile`,
  `/api/courses/visit`, `/api/courses/[courseid]/locks`, `/version`), plus Better Auth's own `/api/auth`.
- Six platform packages arrive: `@tutors/app-config`, `@tutors/identity`, `@tutors/logger`,
  `@tutors/privacy`, `@tutors/rbac` and `@tutors/runtime`.
- Four service packages arrive: `@tutors/connect` and `@tutors/identity-sveltekit` under
  `services/identity/`, `@tutors/data-api` (`services/data`) and `@tutors/community`, which on this
  rung holds only the browser's anonymous database client.
- `operate/supabase/` holds two migrations that create four tables with row-level security on
  every one, and a local stack (`pnpm db:up`) of Postgres, PostgREST and a gateway.
- `tests/security/` holds the route matrix and what it runs on: a migrated PGlite, a
  PostgREST-shaped server, a course host and the stand-in GitHub.
- Four layer rules guard the new server boundary, and Rules 0030 to 0043 state the requirements.
- The browser tests run the same build twice: anonymous, and signed in as two people.
- The release kit of rungs 1 to 6, carried up: one version at the root, every package at `0.0.0`,
  the reader built once, shipped with a manifest and tested as shipped, the version in the
  footer's one marked element, and the stored preferences and message keys in the contract. The
  reader is now a server, so the archive holds `build/` and the `package.json` a host installs its
  run-time packages from, and `release:verify` starts it as a host would. The environment
  variables, the migrations and the server's routes join the contract; a released migration is
  never edited; `release:check` checks the environment contract against the code and
  `.env.example`; and `GET /version` (from `@tutors/runtime`) is the one route that answers the
  version, the commit and the build date. `@tutors/app-config` takes `APP_VERSION` from the rung's
  root, so the server logs the version it was released as ([the-release.md](the-release.md)).

## System context

Who uses rung 7, and the outside systems it really touches. Anonymous reading, the default, needs
only the course host; GitHub and Supabase are reached only when sign-in is configured.

```mermaid
C4Context
  title Rung 7: system context
  Boundary(students, "Students") {
    Person(student, "Student", "Reads a course; may sign in with GitHub")
  }
  Boundary(lecturers, "Lecturers") {
    Person(lecturer, "Lecturer", "Named in the course's enrollment.yaml educators; locks topics")
  }
  Boundary(authors, "Authors") {
    Person(author, "Course author", "Writes the course folder and publishes it")
  }
  System_Boundary(ladder, "This rung") {
    System(tutors, "Tutors rung 7", "The tutors CLI, and the reader with its own server")
  }
  Boundary(outside, "Outside services") {
    System_Ext(host, "Course host", "Serves the published tutors.json, for example Netlify")
    System_Ext(github, "GitHub", "OAuth sign-in")
    System_Ext(supabase, "Supabase project", "Postgres behind PostgREST, row-level security on every table")
  }
  Rel(student, tutors, "Reads courses")
  Rel(lecturer, tutors, "Locks topics")
  Rel(author, tutors, "Builds with")
  Rel(author, host, "Publishes to")
  Rel(tutors, host, "Reads tutors.json")
  Rel(tutors, github, "Sign-in")
  Rel(tutors, supabase, "Stores data")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="3")
```

## Containers

Every runnable thing and data store in the rung. The reader is now two containers: the pages a
browser runs, and the server that answers them. The browser holds only the public key; the
service key never leaves the server.

```mermaid
C4Container
  title Rung 7: containers
  Boundary(people, "People") {
    Person(person, "Student or lecturer")
  }
  System_Boundary(rung, "Rung 7") {
    Container(spa, "Reader in the browser", "SvelteKit client, Svelte 5", "Draws every course page; holds the public key")
    Container(server, "Reader's server", "SvelteKit, Node adapter", "Session, authorization, validation, writes with the service key")
    Container(cli, "tutors CLI", "Node, @tutors/cli", "website, build and validate")
    ContainerDb(db, "Database", "Postgres behind PostgREST", "Four tables, row-level security on each")
  }
  Boundary(outside, "Outside services") {
    System_Ext(host, "Course host", "tutors.json over HTTPS")
    System_Ext(github, "GitHub", "OAuth")
  }
  Rel(person, spa, "Uses")
  Rel(spa, server, "JSON to /actor and /api", "session cookie")
  Rel(spa, db, "Reads locks, catalogue", "public key")
  Rel(server, db, "Reads and writes", "service key")
  Rel(spa, host, "GET tutors.json")
  Rel(server, host, "Reads educators")
  Rel(server, github, "OAuth", "Better Auth")
  Rel(cli, host, "Output published there")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

The CLI is unchanged from rung 6: it still builds the course the reader reads. The database is
optional. `pnpm dev:signed-in` puts the mono-repo's persistence stub in its place, and `pnpm check`
puts PGlite there, migrated by the same SQL.

## Components

The part this rung introduces: the reader's server, from the hooks to the database. Each box is a
module in `src/apps/reader/src/` or a package it calls.

```mermaid
C4Component
  title Rung 7: the reader's server
  Boundary(browser, "Browser") {
    Container_Ext(spa, "Reader in the browser", "SvelteKit client")
  }
  Container_Boundary(server, "Reader's server") {
    Component(hooks, "hooks.server.ts", "SvelteKit handle", "Request logger, locale, security headers, identity handle")
    Component(idh, "Identity handle", "@tutors/identity-sveltekit", "Better Auth at /api/auth; session into locals.actor")
    Component(routes, "Server routes", "+server.ts", "/actor, /api/me, /api/profile, /api/courses/visit, /api/courses/[courseid]/locks")
    Component(store, "store.ts, service-client.ts", "lib/server/api", "The only writes; the service-key client")
    Component(http, "http.ts, validate.ts", "lib/server/api", "requireUser, readJson, valid; field checks")
    Component(access, "access.ts, authorization.ts", "lib/server/api", "authorize and can(): role from the course's educators")
    Component(rbac, "Permission table", "@tutors/rbac/permissions", "Which role may do what")
  }
  Boundary(outside, "Outside the server") {
    System_Ext(github, "GitHub", "OAuth")
    System_Ext(host, "Course host", "tutors.json")
    ContainerDb_Ext(db, "Database", "Postgres, RLS")
  }
  Rel(spa, hooks, "Requests, session cookie")
  Rel(hooks, idh, "Last in the chain")
  Rel(hooks, routes, "Resolves")
  Rel(routes, http, "Who, what")
  Rel(routes, access, "May they?")
  Rel(access, rbac, "roleHasPermission")
  Rel(routes, store, "Writes")
  Rel(idh, github, "Code exchange")
  Rel(access, host, "tutors.json")
  Rel(store, db, "service key")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

Every writing route asks its questions in one order: **who** (`requireUser`: 401), **what**
(`readJson` and `validate.ts`: 415, 413, 400), and **may they** (`authorize`: 403, or 503 when the
course's educators cannot be read). Only then does `store.ts` write. The lock route is the only one
that needs a role; `/api/me` and `/api/profile` need only a session, and key what they write by the
session's login. `/api/courses/visit` needs no session: it counts a visit only for a course the
server itself finds published, and takes the course's title from the course, not the request.

## The workspace and its rules

Twenty-four packages, by area. An arrow means "may import"; the areas point one way, from apps
down to the course contract. The rules come from `.dependency-cruiser.cjs`.

```mermaid
flowchart TB
  subgraph apps["src/apps"]
    cli["cli"]
    reader["reader"]
  end
  subgraph ui["src/ui"]
    components["ui-components"] --> navigation["ui-navigators"] --> primitives["ui-primitives"]
    primitives --> themes["themes"]
    navigation --> a11y["a11y"]
  end
  subgraph services["src/services"]
    course_svc["course"]
    data["data-api"]
    community["community"]
    connect["connect"]
    idsk["identity-sveltekit"]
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
    rules["rules"] --> types
  end
  apps --> ui
  apps --> services
  ui --> services
  services --> platform
  platform --> course
  cli --> gen
```

The arrows are the general direction; a package may also skip a level (the reader imports
`@tutors/rbac`, for example). The rules, in plain words:

| Rule | What it forbids |
|---|---|
| `course-types-import-nothing` | `course/types`, the serialized contract, importing anything outside itself |
| `course-does-not-import-apps-or-ui` | course packages importing apps, services or UI |
| `rules-knows-no-generator`, `site-knows-no-authoring` | validation reaching into generation; the site renderer reading author files |
| `platform-imports-no-services-ui-or-apps` | a platform package importing upward. This is why `@tutors/rbac` is handed its lock store by the app |
| `services-import-no-ui` | a service importing UI or apps |
| `themes-and-accessibility-import-no-other-ui`, `primitives-import-no-navigation-or-components`, `navigation-imports-no-components` | the UI layers pointing the wrong way |
| `only-apps-compose` | anything but an app or a tool importing an app |
| `browser-packages-do-not-import-generator`, `browser-packages-use-no-node-builtin` | browser code importing the Node generator or Node builtins |
| `browser-reaches-no-server-module` | a page, layout or `hooks.client.ts` reaching, by any path, `hooks.server.ts`, `lib/server/`, a `+server.ts` route or the identity adapter's server half |
| `private-env-only-on-the-server` | anything but a server-only module importing `$app/env/private` |
| `database-client-in-two-places` | `@supabase/*` imported anywhere but `services/community` and the reader's `lib/server` |
| `identity-provider-only-in-its-adapter` | Better Auth imported anywhere but `services/identity/sveltekit` |
| `tools-are-not-imported`, `workspace-imports-resolve`, `no-circular` | product code importing tools; an `@tutors` import that cannot resolve; cycles |

`pnpm check:layers` runs these. `tests/architecture/packages.test.ts` adds four more: each
package's exports match `reports/api-surface.md`, no import reaches past an entry point, every
`@tutors` import is declared in `package.json`, and every declared dependency is used. Rule 0040
(`data.feature`) writes a page that breaks each of the four server-boundary rules and checks that
each fires, and `tests/e2e/signed-in/build.spec.ts` searches the built client for every secret the
test server was started with.

## How it works

### Signing in

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant S as Reader's server
  participant G as GitHub
  B->>S: POST /api/auth/sign-in/social (provider github)
  S-->>B: redirect to GitHub
  B->>G: authorize
  G-->>B: redirect to /api/auth/callback/github
  B->>S: callback with code
  S->>G: exchange code, read the account
  S-->>B: Set-Cookie: encrypted session (PRIVATE_AUTH_SECRET)
  B->>S: GET /actor (cookie)
  S->>S: identity handle decrypts the cookie into locals.actor
  S-->>B: the actor, or null
  B->>S: PUT /api/me (JSON)
  S->>S: requireUser, then upsert tutors-connect-users from the session
```

`createIdentityClient` in `@tutors/identity-sveltekit` starts sign-in and refuses a return address
on another origin. The session is a cookie Better Auth encrypts, so the server keeps no session
table; a cookie changed in the browser, or made with another secret, fails to decrypt and is
nobody (Rule 0031). From here on the server believes only `locals.actor`: a login in a request body
is ignored (Rule 0033). `/actor` is how the browser learns who it is; an anonymous reader never
asks (Rule 0030). With `pnpm dev:signed-in`, GitHub is the mono-repo's stand-in.

### A lecturer locks a topic

```mermaid
sequenceDiagram
  autonumber
  participant L as Lecturer's browser
  participant R as @tutors/rbac
  participant LS as lock-store.ts (app)
  participant S as PUT /api/courses/[courseid]/locks
  participant A as can()
  participant H as Course host
  participant D as tutors_content_locks
  L->>R: Educator Control switch: toggleContentLock
  R->>R: show it locked at once
  R->>LS: upsertLock
  LS->>S: dataApi.setLock, JSON, session cookie
  S->>S: requireUser (401), validate (415, 413, 400)
  S->>A: authorize(user, "content:lock", course)
  A->>H: GET tutors.json (cached 5 minutes)
  H-->>A: enrollment.educators
  A-->>S: educator, so allowed (else 403)
  S->>D: upsert with the service key, locked_by = session login
  S-->>LS: 200
  LS-->>R: saved
  Note over R: refused or unreachable puts the lock back and shows a toast (Rule 0036)
```

The switch is drawn only for an educator, but hiding it protects nothing: the route makes the
decision. The body must be JSON because a page on another site cannot send JSON with the reader's
cookie without first asking the server, which answers no such question; SvelteKit also refuses a
cross-origin form post before any route runs (Rule 0038). `can()` reads the role from the course's
own published `tutors.json` on a host the operator allows (Netlify, or `PRIVATE_COURSE_HOSTS`), never
from the browser (Rule 0034).

### A student stops seeing it

```mermaid
sequenceDiagram
  autonumber
  participant B as Student's browser
  participant C as @tutors/community (anon client)
  participant D as Database
  participant R as @tutors/rbac
  participant UI as Cards, tree, search, walls
  B->>C: course opens: getLocksForCourse
  C->>D: SELECT tutors_content_locks (public key)
  Note over D: RLS: anon may SELECT locks, and write nothing
  D-->>C: rows
  C-->>R: contentLocks
  R-->>UI: is this route visible?
  UI-->>B: the topic, and everything in it, is left out
```

A student's cards wait for the locks in a course with an `enrollment.yaml`, so a locked card never
flashes up, and a student who lands on a locked page is sent home once the locks load (Rule 0035).
This is a teaching aid, not access control: `tutors.json` is public, and anyone can read a locked
page from it. What the server protects is the lock itself.

## Data

The four tables, from `operate/supabase/migrations/`. There are no foreign keys; the dotted lines
are the logins and course ids the server joins on.

```mermaid
erDiagram
  users["tutors-connect-users"] {
    text github_id PK
    text email
    text full_name
    text avatar_url
    text online_status
    timestamptz date_last_accessed
    text sentiment
  }
  profiles["tutors-connect-profiles"] {
    text tutorId PK
    jsonb profile
  }
  courses["tutors-connect-courses"] {
    text course_id PK
    timestamptz visited_at
    bigint visit_count
    json course_record
  }
  locks["tutors_content_locks"] {
    uuid id PK
    text course_id
    text lo_route
    boolean locked
    text locked_by
    timestamptz locked_at
  }
  users ||..o| profiles : "github_id = tutorId"
  users ||..o{ locks : "github_id = locked_by"
  courses ||..o{ locks : "course_id"
```

| Table | anon (public key) | authenticated | service_role (reader's server) |
|---|---|---|---|
| `tutors-connect-users` | nothing | nothing | everything |
| `tutors-connect-profiles` | nothing | nothing | everything |
| `tutors-connect-courses` | read | nothing | everything |
| `tutors_content_locks` | read | nothing | everything |

The second migration ends by checking that no more access remains than this, and fails if it does.
The types the lock passes through, in the browser and on the server:

```mermaid
classDiagram
  class Actor {
    <<@tutors/identity>>
    subject: string
    login: string
    name: string | null
    email: string | null
    image: string | null
  }
  class Enrollment {
    <<@tutors/model>>
    educators?: string[]
    whitelist: string[]
    students: Student[]
  }
  class CourseFacts {
    <<lib/server/api/authorization.ts>>
    courseId: string
    title: string | null
    educators: string[]
    isPrivate: boolean
    credits: string | null
  }
  class ContentLock {
    <<@tutors/rbac>>
    id?: string
    course_id: string
    lo_route: string
    locked: boolean
    locked_by: string
    locked_at?: string
  }
  class LockStore {
    <<interface, @tutors/rbac>>
    getLocksForCourse(courseId) ContentLock[]
    upsertLock(courseId, loRoute, locked) LockWriteResult
  }
  class readerLockStore {
    <<apps/reader/src/lib/lock-store.ts>>
  }
  Enrollment ..> CourseFacts : educators read from tutors.json
  Actor ..> CourseFacts : login in educators?
  LockStore <|.. readerLockStore
  LockStore ..> ContentLock
```

`LockWriteResult` is `"saved" | "refused" | "unavailable" | "unreachable"`; `Role` is `student` or
`educator`, and `Permission` includes `content:lock`, which only `educator` has.

## Design decisions

### 1. One feature runs the whole height

- **Decision:** the rung has one feature, the content lock, and every new piece is there because the
  lock needs it.
- **Context:** the plan's rung 7 carried localization, logging, metrics, authentication,
  authorization, server boundaries, database access and migrations ([the-ladder.md](../../docs/the-ladder.md),
  open question 1).
- **Alternatives considered:** split identity and persistence into two rungs; lift every data route
  upstream has.
- **Why:** a lock needs someone to be somebody, a role, a write only the server may make, a table and
  a policy, so each piece has a reason a reader can see ([design/rung-7.md](../../docs/design/rung-7.md)).
  Localization moved to rung 6 and metrics to rung 10 to keep it one idea.
- **Consequences:** routes the lock does not need (Moodle sync, enrollment export, analytics) are
  trimmed, and "My courses" stays the simple front door.
- **Revisited in:** [rung 8](../../rung-08-live/docs/architecture.md) adds presence, quizzes and
  whiteboards on the same server.

### 2. One authorization check, from the course's own educators

- **Decision:** every route that needs a role asks `can()` in `lib/server/api/authorization.ts`,
  which reads `enrollment.educators` from the course's published `tutors.json`.
- **Context:** upstream's lock route uses an older `requireEducator` that reads only Netlify and
  compares logins differently.
- **Alternatives considered:** keep upstream's two checks; keep roles in the database; trust a role
  the browser sends.
- **Why:** the course author already says who teaches it, in a file the server can read without
  trusting the request; one check means one behaviour to test.
- **Consequences:** an educator's role can be five minutes old (an hour while the host is down), and
  a host that cannot be read gives 503, not a guess. Which hosts are read is the operator's
  decision (`PRIVATE_COURSE_HOSTS`).
- **Revisited in:** not in the ladder. [Rung 10](../../rung-10-target/docs/architecture.md), as upstream,
  still has both.

### 3. The browser never writes; the service key never leaves the server

- **Decision:** browser code reaches the server's data only through `@tutors/data-api`; writes go
  through server routes that use the service key; the public key may read locks and the catalogue,
  and write nothing.
- **Context:** the public key is in every page, so anything it can do, anyone can do.
- **Alternatives considered:** browser writes guarded by RLS policies keyed on a Supabase Auth user
  (the reader signs in with Better Auth, not Supabase Auth); upstream's expand-and-contract path of
  grants.
- **Why:** a decision made on the server, from a verified session, cannot be changed by the person
  asking. The migrations start from upstream's end state because the ladder has no older browsers
  to keep working.
- **Consequences:** four layer rules guard the boundary, and the second migration fails if more
  access remains than intended.
- **Revisited in:** [rung 8](../../rung-08-live/docs/architecture.md) lets the public key read one more
  table (`tutors-connect-latest`) and call `realtime_watch`.

### 4. The app hands `@tutors/rbac` its lock store

- **Decision:** `@tutors/rbac` declares a `LockStore` interface; the reader composes the store in
  `src/lib/lock-store.ts` and installs it with `setLockStore` in `hooks.client.ts`.
- **Context:** upstream's lock store lives in the rbac package and imports two services, against the
  area direction every other package keeps.
- **Alternatives considered:** lift it as upstream has it and relax the platform rule.
- **Why:** the app is the composition root and may import anything; the platform package then
  imports no service, so `platform-imports-no-services-ui-or-apps` holds without an exception.
- **Consequences:** a deliberate difference from the mono-repo, recorded as a candidate fix there.
- **Revisited in:** [rung 10](../../rung-10-target/docs/architecture.md) is upstream's shape, where
  `rbac/src/lock-store.ts` imports the services again.

### 5. JSON-only routes, and no CORS

- **Decision:** every data route accepts `application/json` and nothing else (415), sends no CORS
  header, and relies on SvelteKit's origin check for forms.
- **Context:** a page on another site can make a browser send a form, plain text or multipart body
  to the reader, with the reader's cookie.
- **Alternatives considered:** CSRF tokens.
- **Why:** a cross-site JSON request needs a preflight the server never approves, so the requests
  another site can send never reach a route that acts on them (Rule 0038, from
  [the-server.md](the-server.md)).
- **Consequences:** no other origin may call the data API.
- **Revisited in:** [rung 10](../../rung-10-target/docs/architecture.md), where `/api/time` lets the origins
  in `PRIVATE_API_ALLOWED_ORIGINS` read it with the reader's cookie, for Tutors Time.

### 6. Proved on PGlite, inside `pnpm check`

- **Decision:** the migrations and policies run on PGlite, a Postgres compiled to WebAssembly, from
  the roles and grants a fresh Supabase project has (`tests/data/schema/supabase-baseline.sql`),
  behind a small PostgREST-shaped server that switches role per request.
- **Context:** the ladder's gates need no Docker, account or network ([design/README.md](../../docs/design/README.md)).
- **Alternatives considered:** mocks of supabase-js; the Supabase CLI's full stack in Docker.
- **Why:** "the server wrote nothing" is then checked in the table, not on a mock. `pnpm db:up` runs
  real Postgres and PostgREST for anyone who wants to look, on port 54421 so it can sit beside a
  Supabase CLI project.
- **Consequences:** Realtime and Supabase Auth are not in the test database; neither is used here.
- **Revisited in:** [rung 8](../../rung-08-live/docs/architecture.md) adds functions, which the
  data-schema check holds to the migrations with their arguments.

### 7. Anonymous unless told otherwise

- **Decision:** `PUBLIC_ANON_MODE` unset means anonymous (`platform/app-config/src/env.js`).
  Upstream, unset means signed in.
- **Context:** `pnpm dev` must still need nothing, as on every earlier rung.
- **Alternatives considered:** upstream's default, with a variable every learner must set.
- **Why:** inferred from the code and the README: the anonymous reader is the one every earlier
  rung's browser tests describe, and they run unchanged against it.
- **Consequences:** `pnpm dev:signed-in` sets `PUBLIC_ANON_MODE=FALSE` itself; a deployment must set
  it to sign readers in.
- **Revisited in:** not in rungs 8 or 9.

## For contributors

Start with [the-server.md](the-server.md), then `src/apps/reader/src/hooks.server.ts`, the route you
are changing, and `src/apps/reader/src/lib/server/api/`. The requirements are in
`tests/bdd/features/{identity,access,data,locks}.feature`.

```bash
pnpm check          # types (reader and root), layers, dead code, and every vitest test
pnpm test:e2e       # the build, anonymous and signed in, in Chromium
pnpm dev:signed-in  # try it as lecturer and student, in two browsers
pnpm release:check  # pnpm check, then the version, changelog, licence, contract, environment and gates
pnpm release:pack   # the demo site, the schema and the built server with its manifest, into release-artefacts/
pnpm release:verify # the same browser tests against the server started from the packed archive
```

| Boundary | Guarded by |
|---|---|
| Who may call each writing route, with which body | `tests/security/routes.test.ts`, every route as anonymous, student and lecturer, checked on the tables |
| What each database role may do | Rule 0039 in `data.feature`, on PGlite and over HTTP with supabase-js |
| Secrets stay on the server | the layer rules, Rule 0040, `tests/e2e/signed-in/build.spec.ts` |
| Privacy inventory matches the schema | Rule 0041 and `tools/scripts/checks/data-schema.ts` |
| Package surfaces and declared dependencies | `tests/architecture/packages.test.ts`, `reports/api-surface.md` |
| The lock journey in a browser | `tests/e2e/signed-in/locks.spec.ts` |
| A release: one version, the contract, the build, the environment, the migrations | `tests/bdd/features/developer/release.feature`, Rules 0064 to 0074, 0076 to 0082; `tests/unit/release*.test.ts` the parts of `tools/release/` |
| Preferences the last release stored still load | Rule 0075, `tests/bdd/features/developer/upgrade.feature` |
| Only `GET /version` answers the commit and the build date | Rule 0081, and `tests/e2e/version.spec.ts` against the archive |

Common mistakes the checks catch:

- importing `lib/server/...` or `$app/env/private` from a page or a component, even through a
  shared module (`browser-reaches-no-server-module`, `private-env-only-on-the-server`);
- creating a Supabase client somewhere new (`database-client-in-two-places`);
- reading a login, role or `locked_by` from a request body: the route matrix sends them to make sure
  they are ignored;
- adding a table without a privacy-inventory entry (Rule 0041), or a grant the second migration
  does not expect;
- adding an export without running `pnpm generate:api-surface`, or an `@tutors` import without
  declaring it;
- editing a migration a release has recorded (Rule 0079), or adding one that drops or renames a
  column in a minor release (Rule 0080);
- a new variable the code reads with no line in `.env.example` (Rule 0082), or a needed one added
  in a minor release (Rule 0078).

## Deliberately left out

- **Presence, quizzes, notebooks and whiteboards:** two people on the same page cannot see each
  other. [Rung 8](../../rung-08-live/docs/architecture.md).
- **A new lock reaching a reader at once:** a student sees it at their next course visit. Rung 8
  brings Realtime for presence; neither upstream nor the ladder uses it for locks.
- **Metrics, error reporting and the deployment:** the server logs one line a request.
  [Rung 10](../../rung-10-target/docs/architecture.md), with `operate/`.
- **The course catalogue as the front door:** the server keeps a reader's visited courses, but `/`
  still opens the default course. Rung 10's catalogue app.
- **Ending a session from the server:** the session is the cookie; no rung adds a session list.
- **Real access control for locked content:** a course that must be private is published privately.
  No rung changes this.
