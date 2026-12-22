# Rung 10: architecture

Rung 10 is the top of the ladder: the whole Tutors system, from the real mono-repo, arranged in the
source areas every earlier rung has used (`apps`, `course`, `ui`, `services`, `platform`). Where
rungs 1 to 8 each add one idea, rung 10 adds everything that remains: three more applications
(the catalogue, the validator and Tutors Time), course creation, learning analytics, metrics and
error reporting, deployment, release engineering, and the quality gates that guard them. It is
regenerated from the mono-repo's `main`, at commit `5042b993`, and `src/` is that commit's, byte for
byte; its `pnpm check` is the mono-repo's CI job "Build & Test", and passes (the
[README](../README.md#what-the-check-runs) maps each step). This document describes that tree; when
the rung is regenerated, this document is brought up to date with it.

**What changed since [rung 8](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/rung-08-live/docs/architecture.md)**

([Rung 9](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/rung-09-testing-the-tests/docs/architecture.md), assurance about the assurance,
changes no product code, so rung 8 is the product rung 10 is compared with.)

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
  staging compose file, a local Caddyfile) and `observability/` (Prometheus and Grafana); a
  top-level `release/` holds release claims, rules, SLOs and the release harness's inputs;
  `.github/workflows/` holds CI, image builds, releases and security scans. Those workflows run in
  the mono-repo only: in the ladder, GitHub runs only the repository root's workflows.
- `tests/` grows to nineteen folders, among them `conformance`, `fuzz`, `mutation`,
  `performance`, `release` and `suite-health`.
- Upstream's shapes, which the ladder changed, return: `@tutors/rbac` imports its lock store's
  services again, and two educator checks and two service-key clients sit side by side.
- The gates are upstream's: `pnpm check` runs types in all five apps, API surface reports, ESLint,
  knip, the portability ratchet, every Vitest suite with coverage and its floors, and the fuzz tests.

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

The mono-repo's layering, from `tools/config/.dependency-cruiser.cjs`: one direction only, each layer
may import its own and any below it. Packages the file assigns to no layer are shown apart.

```mermaid
flowchart TB
  subgraph apps["apps (src/apps, except the CLI)"]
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
    coursepk["tutors-types, tutors-model-lib, course-rules, tutors-gen-lib, tutors, tutors-lite, tutors-create"]
    cli["tutors-cli"]
    found["tutors-time-lib, realtime, identity, logger, metrics"]
  end
  subgraph unlayered["in no layer"]
    other["quiz, app-config, runtime"]
  end
  apps --> uicomp --> uinav --> uiprim --> feature --> core --> foundation
```

Beside the layers, one coarse rule follows the folders: `course ← platform ← services ← ui ← apps`.
Code imports from its own area or one to its left.

| Rule | What it forbids |
|---|---|
| `layer-foundation` … `layer-ui-components` | a layer importing one above it |
| `area-course` … `area-ui` | an area importing one to its right |
| `identity-provider-only-in-adapter`, `identity-no-server-in-browser` | Better Auth outside its adapter; a browser entry reaching a server module or private variables |
| `identity-contracts-self-contained`, `realtime-contracts-self-contained` | the identity and Realtime ports importing anything |
| `course-rules-no-file-system` | the validator using Node builtins, so the CLI and the browser run the same rules |
| `no-app-to-app`, `no-cross-workspace-relative-import` | an app importing another app; reaching into another workspace by a relative path |
| `no-database-client-in-browser-code`, `ui-primitives-no-data-features` | a Supabase client in browser code outside the anonymous factory; primitives reaching data packages |
| `tutors-types-self-contained` | `course/types` importing anything |
| `no-cross-package-cycle` | a cycle between packages |

Every rule runs in `pnpm check`, as a ratchet: `tests/architecture/dependency-rules.test.ts` fails on a
violation that is new, and on an entry in `tests/architecture/known-violations.txt` that no longer
occurs, so the file can only shrink. It records two breaches, four lines: `services/course` reads the
icon library from `ui/themes` (against a layer and an area), and `platform/rbac`'s lock store reaches
the database client and the data API (against the area direction; decision 4). Each rule has a
negative fixture in `tests/architecture/fixtures/`. `pnpm architecture-report` prints every
violation, the known ones included. Rungs 3 to 9 hold the same ideas with names of their own and no
exceptions; see [rung 8's rules](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/rung-08-live/docs/architecture.md#the-workspace-and-its-rules).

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
the database before and after its migration (`docs/guides/MIGRATIONS.md`). The student is always the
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
presence and whiteboard tables are as in [rung 8](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/rung-08-live/docs/architecture.md#data), and the
reader's tables as in [rung 7](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/rung-07-auth-and-data/docs/architecture.md#data). Upstream, the older tables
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
restricts who may read them. The contract step that narrows the public key's access to student
data, once the release that moved it behind the server was everywhere, is now a migration of its
own (`20261216000000_revoke_anon_student_data.sql`); `operate/supabase/contracts/` holds the next
one when there is one.

## Design decisions

### 1. Five source areas, package names unchanged

- **Decision:** source is arranged by responsibility (`apps`, `course`, `ui`, `services`,
  `platform`) while every workspace keeps its upstream package name.
- **Context:** the mono-repo's old layout (`apps/`, `packages/jsr/`, `packages/svelte/`) grouped
  code by how it was published; [docs/REPO-RESTRUCTURE.md](REPO-RESTRUCTURE.md) records the move.
- **Alternatives considered:** renaming packages to match their folders, as the ladder's rungs do.
- **Why:** imports keep working after a directory move (from REPO-RESTRUCTURE.md).
- **Consequences:** names and folders disagree in places (`platform/rbac` is `@tutors/rbac`,
  `course/model` is `@tutors/tutors-model-lib`), and rungs 3 to 8 use different names for the same
  packages.
- **Revisited in:** this is the target; the mono-repo made the move, and rung 10 is regenerated from it.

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
  ([design/rung-7.md](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/docs/design/rung-7.md)).
- **Alternatives considered:** carrying the ladder's fixes up into rung 10.
- **Why:** rung 10 is a snapshot of the mono-repo, not the ladder's version of it.
- **Consequences:** a platform package depends on services, against the area direction; two checks
  read educators from different hosts and fail with different codes.
- **Revisited in:** rung 10's regeneration, if the mono-repo takes the fixes.

### 5. Migrations expand, then contract, a release apart

- **Decision:** a release only adds (nullable columns, new tables, functions); removals wait in
  `operate/supabase/contracts/` until no deployed release uses what they remove.
- **Context:** pods of the old and new release run against one database during a rollout
  (`docs/guides/MIGRATIONS.md`).
- **Alternatives considered:** the ladder's approach on rungs 7 and 8, starting from the end state.
- **Why:** a contract step applied too early breaks the release still serving readers.
- **Consequences:** code keeps fallbacks for an older database (the `PGRST202` path in
  `store.ts`), and the older tables have no migration of their own. The step that revoked the
  public key's reads of student data waited in `contracts/` a release, and is now a migration.
- **Revisited in:** this is the target.

### 6. Rung 10 is regenerated, not repaired

- **Decision:** rung 10 is the mono-repo's tracked files at one commit, exported with `git archive`,
  with the fewest adaptations that let it stand as a rung: its own README, this document, a root
  `package.json` whose `check` is the mono-repo's "Build & Test" job, and one test left out of that
  run because it needs the git root.
- **Context:** the copy that was here before was an approximate migration that failed its tests, app
  type checks and layers ([design/README.md](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/docs/design/README.md), L0 and L10).
- **Alternatives considered:** repairing that tree gate by gate, as the repair pull request did for
  rungs 2 and 4; or rearranging the mono-repo again for the ladder.
- **Why:** the ladder's promise is "what you read here is what you will meet in the mono-repo". Only
  a copy keeps it, and a copy is cheap to make again (the README's "Regenerate it").
- **Consequences:** `src/` is identical to the mono-repo's, and a test of the export proves it. The
  rung keeps upstream's names, version (18.1.0) and quirks; the ladder's release version cannot
  replace the root version, because tests hold it, so it is in `version.txt` (README, "The version").
  The ladder's additions stay few and in files of their own. Gates that need Docker, the network or a
  pull request run only upstream.
- **Revisited in:** each regeneration.

## For contributors

Rung 10 is where the climb meets the real repository. Climb to [rung 8](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/rung-08-live/docs/architecture.md)
for the product in small pieces, then read here what each piece grew into, and contribute to
[tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo). The guides in `docs/guides/`
(`RBAC.md`, `SERVER-WRITES.md`, `MIGRATIONS.md`, `WHITEBOARD.md`) and `tests/TESTING.md` explain the
mono-repo's practices.

```bash
pnpm install --frozen-lockfile   # Node 26.13 or later, pnpm 11.24
pnpm check                       # the mono-repo's "Build & Test" job, as the README maps it
cp .env.example .env && pnpm dev # the reader, anonymous, on :5173
```

| Boundary | Guarded by | In rung 10's `pnpm check`? |
|---|---|---|
| Layers, areas and ports | `tools/config/.dependency-cruiser.cjs`, `tests/architecture/dependency-rules.test.ts` | yes |
| Only the adapter drives Realtime | `tests/architecture/realtime-boundary.test.ts` | yes |
| Routes that write | `tests/security/security.test.ts`, `mutating-routes.txt` | yes |
| Dead code and vendor ties | `pnpm check:knip`, `pnpm check:portability` | yes |
| Migrations never edited | `pnpm check:migrations` | no: it compares against a base ref, as if the rung were the git root |
| Containers, Kubernetes schemas | `ci.yml`: container smoke, platform conformance | no: needs Docker |

## Deliberately left out

- **The gates that need Docker, the network or a pull request:** container smoke tests, end-to-end
  journeys against built images, the dependency audit, the generator differential, mutation of
  changed modules. They are here, with their scripts and baselines; the README lists them and why
  they run only upstream.
- **Rung 9's assurance as the ladder teaches it:** mutation floors, fuzzing and suite health exist
  here in upstream's form (`tests/mutation`, `tests/fuzz`, `tests/suite-health`); rung 9 introduces
  them one at a time.
- **The ladder's own fixes:** one educator check, `@tutors/rbac` free of services, the five-minute
  window in Live, and the accessibility fixes rungs 7 and 8 record. Rung 10 shows upstream without
  them.
- **`proposal.md` and `CLAUDE.md`:** planning and agent notes from the mono-repo that no check reads.
