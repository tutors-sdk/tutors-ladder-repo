# Rung 10: architecture

Rung 10 is the top of the ladder: the whole Tutors system, from the real mono-repo, arranged in the
source areas every earlier rung has used (`apps`, `course`, `ui`, `services`, `platform`). Where
rungs 1 to 8 each add one idea, rung 10 adds everything that remains: three more applications
(the catalogue, the validator and Tutors Time), course creation, learning analytics, metrics and
error reporting, deployment, release engineering, and the quality gates that guard them. It is a
structural migration, not yet a working rung: its README lists what does not run, and its
`pnpm check` does not pass. Read it for its shape. This document describes `rung-10-target/` as it is on
`main` now; rung 10 will be regenerated from the restructured mono-repo's `main`, and this document
with it.

**What changed since [rung 8](../../rung-08-live/docs/architecture.md)**

(Rung 9, assurance about the assurance, is in progress and changes no product code.)

- Three more apps: `src/apps/catalogue` (every course, with visit counts), `src/apps/validator`
  (checks a published course in the browser) and `src/apps/time` (Tutors Time, class activity for
  lecturers). Every app now serves `/healthz`, `/healthz/live`, `/metrics` and `/version`.
- The CLI becomes the one `tutors` program (`src/apps/cli`, published to npm by
  `src/apps/cli/npm/tutors`), with `build`, `website`, `validate`, `import`, `rewire` and `create`.
  The generator splits into `@tutors/tutors` (json for the reader) and `@tutors/tutors-lite`
  (a website of its own), over `@tutors/tutors-gen-lib`; `@tutors/tutors-create` (`course/creation`)
  authors courses.
- New packages: `@tutors/tutors-time-lib` (`services/time`), `@tutors/metrics` (`platform/metrics`)
  and `@tutors/tour` (`ui/tours`). Thirty-eight workspace packages in all.
- Package names are upstream's, not the ladder's: `@tutors/tutors-model-lib`, `@tutors/tutors-types`,
  `@tutors/course-rules`, `@tutors/tutors-gen-lib`, `@tutors/tutors-cli`, and apps named
  `tutors-reader`, `tutors-live` and so on, where rungs 3 to 8 say `@tutors/model`, `@tutors/types`,
  `@tutors/rules`, `@tutors/gen`, `@tutors/cli` and `@tutors/reader`.
- The reader's server gains learning analytics (`/api/analytics`), Tutors Time's data
  (`/api/time/[courseId]`), the enrollment export and Moodle sync for Educator Control, and the
  older `/api/locks` route beside `/api/courses/[courseid]/locks`.
- `operate/` grows from `supabase/` into `deploy/` (Kubernetes with kind and OpenShift variants, a
  staging compose file, a local Caddyfile), `observability/` (Prometheus and Grafana) and
  `release/`; `.github/workflows/` holds CI, image builds, releases and security scans.
- `tests/` grows to nineteen folders, among them `conformance`, `fuzz`, `mutation`,
  `performance`, `release` and `suite-health`.
- Upstream's shapes, which the ladder changed, return: `@tutors/rbac` imports its lock store's
  services again, and two educator checks and two service-key clients sit side by side.

## System context

Who uses the complete system, and every outside system the repository really reaches.

```mermaid
C4Context
  title Rung 10: system context
  Boundary(learners, "Learners") {
    Person(student, "Student", "Reads courses; time and presence recorded when signed in")
  }
  Boundary(teachers, "Teachers") {
    Person(lecturer, "Lecturer", "Locks content, watches Live, reads Tutors Time, syncs Moodle")
    Person(author, "Course author", "Creates, validates and publishes courses")
  }
  Boundary(builders, "Builders") {
    Person(contributor, "Contributor or operator", "Changes, releases and runs Tutors")
  }
  System_Boundary(ladder, "This rung") {
    System(tutors, "Tutors", "The tutors CLI and five web apps: reader, catalogue, validator, Live and Time")
  }
  Boundary(outside, "Outside services") {
    System_Ext(github, "GitHub", "OAuth sign-in, Actions, releases")
    System_Ext(netlify, "Netlify", "Hosts courses and the apps")
    System_Ext(supabase, "Supabase", "Postgres with RLS, and Realtime")
    System_Ext(moodle, "Moodle", "Assignments and submissions")
    System_Ext(npm, "npm registry", "Publishes the tutors program")
  }
  Rel(student, tutors, "Reads")
  Rel(lecturer, tutors, "Teaches with")
  Rel(author, tutors, "Builds with")
  Rel(contributor, github, "Pull requests, releases")
  Rel(tutors, netlify, "Deployed to, reads tutors.json")
  Rel(tutors, github, "Sign-in")
  Rel(tutors, supabase, "Data, broadcasts")
  Rel(tutors, moodle, "Syncs from")
  Rel(github, npm, "Publishes to")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="3")
```

The apps can also run as containers (`SVELTEKIT_ADAPTER=node`, `operate/deploy/k8s/`), scraped by
Prometheus (`operate/observability/`); Netlify is the default adapter (`@tutors/app-config`'s
`adapterFor`).

## Containers

Five SvelteKit apps share the packages below them; only the reader has data routes. Every app has a
server, if only for health, metrics and its version.

```mermaid
C4Container
  title Rung 10: containers
  Person(student, "Student or lecturer")
  Person(author, "Course author")
  Boundary(readerb, "Reader") {
    Container(spa, "Reader in the browser", "SvelteKit client", "Courses, quizzes, whiteboards, My time, creation wizard")
    Container(server, "Reader's server", "SvelteKit", "Session, authorization, analytics, locks, presence, Time data, Moodle sync")
  }
  Boundary(courseb, "Courses") {
    Container(cli, "tutors CLI", "Node, @tutors/tutors-cli", "build, website, validate, import, rewire, create")
    System_Ext(host, "Course host", "tutors.json")
  }
  Boundary(appsb, "Other apps") {
    Container(live, "Tutors Live", "SvelteKit", "Who is reading what, now")
    Container(time, "Tutors Time", "SvelteKit", "Class activity, read from the reader")
    Container(catalogue, "Catalogue", "SvelteKit", "Every course, with visits")
    Container(validator, "Validator", "SvelteKit", "Checks a published tutors.json")
  }
  Boundary(datab, "Data") {
    ContainerDb(db, "Supabase Postgres", "RLS", "Users, analytics, locks, presence, whiteboards, errors")
    System_Ext(realtime, "Supabase Realtime", "Broadcast")
  }
  Rel(student, spa, "Uses")
  Rel(author, cli, "Runs")
  Rel(spa, server, "JSON to /api", "session cookie")
  Rel(server, db, "Reads and writes", "service key")
  Rel(spa, db, "Public reads", "public key")
  Rel(server, realtime, "Publishes to Live")
  Rel(live, realtime, "Subscribes")
  Rel(time, server, "GET /api/time", "cookie, allowed origin")
  Rel(catalogue, db, "Catalogue", "public key")
  Rel(validator, host, "GET tutors.json")
  Rel(cli, host, "Output published there")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="2")
```

Tutors Time is the one app that reads another app's server: it asks the reader's `/api/time` with
the reader's cookie, from an origin the reader lists in `PRIVATE_API_ALLOWED_ORIGINS`. Every other
app reads only what the public key may read, or nothing at all.

## Components

The reader's server, the part that grew most since rung 8. Its modules are in
`src/apps/reader/src/`.

```mermaid
C4Component
  title Rung 10: the reader's server
  Container_Ext(spa, "Reader in the browser", "SvelteKit client")
  Container_Boundary(server, "Reader's server") {
    Component(hooks, "hooks.server.ts", "SvelteKit handle", "Request logger, metrics, locale, security headers, identity")
    Component(ops, "Operations routes", "+server.ts", "/healthz, /healthz/live, /metrics, /version")
    Component(data, "Data routes", "+server.ts", "/actor, /api/me, /api/profile, /api/courses/visit, /api/presence, /api/live/activity, /api/whiteboard, /api/analytics, /api/locks")
    Component(edu, "Educator routes", "+server.ts", "/api/courses/[courseid]/locks, enrollment, moodle-sync")
    Component(can, "can()", "lib/server/api/access.ts, authorization.ts", "Role from the course's educators, hosts and admins")
    Component(req, "requireEducator", "lib/server/educator.ts", "Upstream's older check, Netlify only")
    Component(timer, "Time route", "+server.ts", "/api/time/[courseId], CORS for allowed origins")
    Component(moodlec, "Moodle sync", "lib/server/moodle", "Assignments and submissions")
    Component(store, "store.ts, time-data.ts", "lib/server/api", "Writes, analytics RPCs, Time rows")
    Component(svc, "Service clients", "api/service-client.ts, supabase-service.ts", "Two service-key clients")
  }
  Boundary(outside, "Outside the server") {
    ContainerDb_Ext(db, "Supabase Postgres", "RLS")
    System_Ext(host, "Course host", "tutors.json")
    System_Ext(moodle, "Moodle", "Web services")
  }
  Rel(spa, hooks, "Requests")
  Rel(hooks, data, "Resolves")
  Rel(hooks, edu, "Resolves")
  Rel(data, can, "May they?")
  Rel(timer, can, "analytics:view")
  Rel(edu, req, "Educator?")
  Rel(data, store, "Writes")
  Rel(edu, moodlec, "Sync")
  Rel(store, svc, "uses")
  Rel(svc, db, "service key")
  Rel(can, host, "tutors.json")
  Rel(req, host, "tutors.json")
  Rel(moodlec, moodle, "Web services")
  UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

Each route still asks who, what and may they, but rung 10 shows two answers to "may they". The
data routes and `/api/time` ask `can()`, the module rung 7 keeps as the only one; the three
Educator Control routes ask `requireEducator`, which reads only Netlify and gives 502 rather than
503 when it cannot read the course. Rung 7 keeps one check, `can()`, for every route, and records
why in its design.

## The workspace and its rules

The mono-repo's layering, from `.dependency-cruiser.upstream.cjs`: one direction only, each layer
may import its own and any below it. Packages the file assigns to no layer are shown apart.

```mermaid
flowchart TB
  subgraph apps["apps (src/apps)"]
    reader["tutors-reader"]
    catalogue["tutors-catalogue"]
    validator["tutors-validator"]
    live["tutors-live"]
    time["tutors-time"]
    reader x-.-x live
  end
  subgraph uicomp["ui-components"]
    components["ui-components"]
  end
  subgraph uinav["ui-navigators"]
    navigation["ui-navigators"]
  end
  subgraph uiprim["ui-primitives"]
    primitives["ui-primitives"]
  end
  subgraph feature["feature"]
    themes["themes"]
    community["community"]
    connect["connect"]
    idsk["identity-sveltekit"]
    rtsb["realtime-supabase"]
    rbac["rbac"]
    privacy["privacy"]
    tour["tour"]
  end
  subgraph core["core"]
    runes["runes"]
    course_svc["course"]
    data["data-api"]
    a11y["a11y"]
    i18n["i18n"]
  end
  subgraph foundation["foundation"]
    logger["logger"]
    metrics["metrics"]
  end
  subgraph unlayered["in no layer"]
    cli["tutors-cli"]
    coursepk["tutors-types, tutors-model-lib, course-rules, quiz, tutors-gen-lib, tutors, tutors-lite, tutors-create"]
    other["app-config, identity, runtime, realtime, tutors-time-lib"]
  end
  apps --> uicomp --> uinav --> uiprim --> feature --> core --> foundation
```

What the mono-repo's rules forbid, and what runs in rung 10 today:

| Rule (upstream file) | What it forbids | In rung 10's `pnpm check:layers`? |
|---|---|---|
| `layer-foundation` … `layer-ui-components` | a layer importing one above it | no |
| `identity-provider-only-in-adapter`, `identity-no-server-in-browser` | Better Auth outside its adapter; a browser entry reaching a server module or private variables | no |
| `identity-contracts-self-contained`, `realtime-contracts-self-contained` | the identity and Realtime ports importing anything | no |
| `course-rules-no-file-system` | the validator using Node builtins, so the CLI and the browser run the same rules | no |
| `no-app-to-app`, `no-cross-workspace-relative-import` | an app importing another app; reaching into another workspace by a relative path | no |
| `no-database-client-in-browser-code`, `ui-primitives-no-data-features` | a Supabase client in browser code outside the anonymous factory; primitives reaching data packages | no |
| `tutors-types-self-contained` (active as `types-imports-nothing`) | `course/types` importing anything | **yes** |
| `no-cross-package-cycle` (active as `no-circular-dependencies`, for every cycle) | a cycle | **yes** |

`.dependency-cruiser.cjs`, the file `pnpm check:layers` runs, keeps only the last two. The upstream
file is kept beside it, partly translated: some rules already say `src/...`, others still say
`apps/` or `packages/`, the mono-repo's old paths, so they would not match rung 10's tree even if
wired in. Upstream, the same rules run as a ratchet (`tests/architecture/dependency-rules.test.ts`
against `known-violations.txt`, which records one known breach: `services/course` reads the icon
library from `ui/themes`). Rungs 3 to 8 hold the same ideas with names of their own and no
exceptions; see [rung 8's rules](../../rung-08-live/docs/architecture.md#the-workspace-and-its-rules).

## How it works

### Tutors Time reads the reader's data

```mermaid
sequenceDiagram
  autonumber
  participant T as Tutors Time (browser)
  participant S as GET /api/time/[courseId]
  participant A as can()
  participant D as Supabase Postgres
  T->>S: OPTIONS (preflight from Time's origin)
  S-->>T: 204 if the origin is in PRIVATE_API_ALLOWED_ORIGINS, else 403
  T->>S: GET with the reader's cookie, start and end
  S->>S: origin, course id, session (401), date range (400)
  S->>A: can(user, "analytics:view", course)
  A-->>S: educator or not (503 if the course cannot be read)
  S->>D: readTimeRows (service key)
  S-->>T: every student's rows for an educator, pseudonymised for anyone else
```

The one route that answers another origin, and so the one exception to rung 7's "JSON only, no
CORS" rule: it allows only listed origins, only `GET`, and still decides who may see what from the
session and the course's own educators.

### A page view is recorded

```mermaid
sequenceDiagram
  autonumber
  participant B as Reader in the browser
  participant S as POST /api/analytics
  participant D as Supabase Postgres
  B->>S: kind page-load, courseId, loId, loType, day (JSON)
  S->>S: requireUser, check each field and the day
  S->>D: rpc record_page_view (service key)
  alt function exists
    D-->>S: ok
  else older database (PGRST202)
    S->>D: get_count_learning_records, then upsert learning_records and calendar
  end
  S-->>B: 204
  loop while the page is open
    B->>S: kind tick
    S->>D: rpc record_heartbeat
  end
```

The fallback exists because upstream migrates by expand and contract: a release must work against
the database before and after its migration (`guides/MIGRATIONS.md`). The student is always the
session's login.

### A lecturer syncs Moodle

```mermaid
sequenceDiagram
  autonumber
  participant L as Educator Control
  participant S as POST /api/courses/[courseid]/moodle-sync
  participant E as requireEducator
  participant H as Netlify
  participant M as Moodle
  participant D as Supabase Postgres
  L->>S: moodleCourseId, moodleSectionId
  S->>E: who and which course
  E->>H: GET tutors.json
  E-->>S: educator, else 401, 400, 502 or 403
  S->>S: body schema (400), Moodle and service key configured (503)
  S->>M: assignments and submissions
  S->>D: write the tables Tutors Time reads (service key)
  S-->>L: ok, or 502
```

The educator check runs before Moodle is contacted, so nobody else can make the server call
Moodle on their behalf.

## Data

The tables the learning analytics and error reporting add since rung 8. The four `realtime_`,
presence and whiteboard tables are as in [rung 8](../../rung-08-live/docs/architecture.md#data), and the
reader's tables as in [rung 7](../../rung-07-auth-and-data/docs/architecture.md#data). Upstream, the older tables
predate `operate/supabase/migrations`: their shapes come from `tests/data/schema/supabase-legacy-tables.sql`
and `src/platform/rbac/sql/002_content_locks.sql`, and `tutors-connect-profiles` has no definition in
the repository.

```mermaid
erDiagram
  learning_records {
    text course_id
    text student_id
    text lo_id
    bigint duration
    bigint count
    timestamptz date_last_accessed
    text type
  }
  calendar {
    date id
    text studentid
    text courseid
    bigint timeactive
    bigint pageloads
  }
  app_errors {
    uuid id PK
    timestamptz created_at
    text app
    text level
    text message
    jsonb context
    text url
    text user_agent
    text course_id
    text student_id
  }
  learning_records }o..o{ calendar : "same student and course, per day"
```

`learning_records` is unique on student, course and learning object; `calendar` on day, student
and course. `record_page_view` and `record_heartbeat` write both; `get_student_count` and
`get_error_counts` read. `app_errors` takes client-side error reports, and a later migration
restricts who may read them. One contract step, `operate/supabase/contracts/revoke_anon_student_data.sql`,
is written but deliberately not yet a migration: it narrows the public key's access once the
release that moved student data behind the server is everywhere.

## Design decisions

### 1. Five source areas, package names unchanged

- **Decision:** source is arranged by responsibility (`apps`, `course`, `ui`, `services`,
  `platform`) while every workspace keeps its upstream package name.
- **Context:** the mono-repo's old layout (`apps/`, `packages/jsr/`, `packages/svelte/`) grouped
  code by how it was published; [MIGRATION.md](../MIGRATION.md) records the move.
- **Alternatives considered:** renaming packages to match their folders, as the ladder's rungs do.
- **Why:** imports keep working after a directory move (from MIGRATION.md).
- **Consequences:** names and folders disagree in places (`platform/rbac` is `@tutors/rbac`,
  `course/model` is `@tutors/tutors-model-lib`), and rungs 3 to 8 use different names for the same
  packages.
- **Revisited in:** the regeneration of rung 10 from the restructured mono-repo.

### 2. Every app is built from packages, and deployed on its own

- **Decision:** five SvelteKit apps, each with its own `netlify.toml` and Kubernetes overlay, share
  the `ui`, `services` and `platform` packages and import no other app.
- **Context:** rung 8 proved the boundary with one second app.
- **Alternatives considered:** one app with many sections.
- **Why:** each app has its own audience and host (for example `validator.tutors.dev`), and a fault
  or a deploy in one does not take the others down (inferred from the per-app deploy files).
- **Consequences:** `no-app-to-app` must hold; Tutors Time reaches the reader only over HTTP, with an
  allowed origin.
- **Revisited in:** this is the target.

### 3. One adapter switch, several hosts

- **Decision:** `adapterFor` in `platform/app-config/src/svelte.js` picks SvelteKit's adapter from
  `SVELTEKIT_ADAPTER`: `node` for the container image, `static` for a folder of files, anything else
  adapter-auto (Netlify).
- **Context:** the same apps ship to Netlify, to Kubernetes or OpenShift, and as files Tutors Studio
  bundles.
- **Alternatives considered:** a build per host, configured in each app.
- **Why:** one build configuration, owned by one package, for every app.
- **Consequences:** health, metrics and version routes on every app, for the container
  orchestrator and Prometheus; `METRICS_TOKEN` guards `/metrics` when set.
- **Revisited in:** this is the target.

### 4. Upstream's lock store and its two educator checks, kept as they are

- **Decision:** rung 10 is upstream as it is: `@tutors/rbac`'s `lock-store.ts` imports
  `@tutors/community` and `@tutors/data-api`; Educator Control's routes ask `requireEducator`, the
  rest ask `can()`.
- **Context:** rung 7 changed both, and recorded each as a candidate fix for the mono-repo
  ([design/rung-7.md](../../docs/design/rung-7.md)).
- **Alternatives considered:** carrying the ladder's fixes up into rung 10.
- **Why:** rung 10 is a snapshot of the mono-repo, not the ladder's version of it.
- **Consequences:** a platform package depends on services, against the area direction; two checks
  read educators from different hosts and fail with different codes.
- **Revisited in:** rung 10's regeneration, if the mono-repo takes the fixes.

### 5. Migrations expand, then contract, a release apart

- **Decision:** a release only adds (nullable columns, new tables, functions); removals wait in
  `operate/supabase/contracts/` until no deployed release uses what they remove.
- **Context:** pods of the old and new release run against one database during a rollout
  (`guides/MIGRATIONS.md`).
- **Alternatives considered:** the ladder's approach on rungs 7 and 8, starting from the end state.
- **Why:** a contract step applied too early breaks the release still serving readers.
- **Consequences:** code keeps fallbacks for an older database (the `PGRST202` path in
  `store.ts`), and the older tables have no migration of their own.
- **Revisited in:** this is the target.

### 6. Rung 10 is regenerated, not repaired

- **Decision:** rung 10 is not repaired gate by gate; it will be regenerated from the restructured
  mono-repo.
- **Context:** the copy on `main` fails its tests, app type checks and layers (README "Status").
- **Alternatives considered:** fixing this tree, as the repair PR did for rungs 2 and 4
  ([design/README.md](../../docs/design/README.md), L0 and L10).
- **Why:** so that rung 10 is the real repository in the target layout rather than an
  approximation of it (from the README).
- **Consequences:** this document describes a tree that will change; nothing here should be read as
  a runnable reference.
- **Revisited in:** the L10 pull request.

## For contributors

Do not start here. Climb to [rung 8](../../rung-08-live/docs/architecture.md) for a working tree, then
contribute to [tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo), whose layout
this rung previews. Inside rung 10, the guides in `guides/` (`RBAC.md`, `SERVER-WRITES.md`,
`MIGRATIONS.md`, `WHITEBOARD.md`) and `tests/TESTING.md` explain the mono-repo's practices.

```bash
pnpm install          # Node 26.13 or later, pnpm 11.24 or later
pnpm build:ui         # works: builds the UI packages' dist/
pnpm check            # check:apps and check:layers; known to fail on this tree
pnpm test             # known to stop before running a test
```

| Boundary | Guarded upstream by | State in rung 10 |
|---|---|---|
| Layers and ports | `.dependency-cruiser.upstream.cjs`, `tests/architecture/dependency-rules.test.ts` | not wired; the test imports `../../scripts/checks/...`, which here is under `tools/` |
| Only the adapter drives Realtime | `tests/architecture/realtime-boundary.test.ts` | searches `apps` and `packages`, the old paths |
| Routes that write | `tests/security/security.test.ts`, `mutating-routes.txt` | present |
| Migrations | `pnpm check:migrations`, the release harness | the script is not in rung 10's `package.json` |
| Everything, on a pull request | `.github/workflows/ci.yml` | expects scripts (`build`, `lint`, `api-report:check`) and files (`.env.example`, `.nvmrc`, `Dockerfile`) rung 10 does not have |

## Deliberately left out

- **A passing `pnpm check`:** see the README's status. The regeneration from the mono-repo brings
  the real gates with the real tree.
- **Rung 9's assurance as the ladder teaches it:** mutation floors, fuzzing and suite health exist
  here in upstream's form (`tests/mutation`, `tests/fuzz`, `tests/suite-health`); the ladder's
  rung 9 (in progress) introduces them one at a time.
- **The ladder's own fixes:** one educator check, `@tutors/rbac` free of services, the five-minute
  window in Live, and the accessibility fixes rungs 7 and 8 record. Rung 10 shows upstream without
  them.
- **The JSR forwarding packages:** omitted, as MIGRATION.md says; the code stays under its domain
  folder.
