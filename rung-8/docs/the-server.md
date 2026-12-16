# The server boundary, followed from a click to a policy

Until rung 6 the reader was a set of files a browser ran. Everything it knew, every reader knew:
the course, the preferences in their own browser, nothing else. Rung 7 gives it a server, and with
the server, a place where a decision can be made that the person asking cannot change.

The rung has one feature, and every new piece serves it: **a lecturer locks a topic, and students
stop seeing it.** That needs someone to be somebody (sign-in), a role (lecturer or student), a
write only the server may make, a table to keep it in, and a policy on that table. This document
follows one lock from the lecturer's click to the database's policy, and back out to a student's
browser, naming what each step decides and what it cannot.

```text
lecturer's browser                           the reader's server                        Postgres
──────────────────                           ───────────────────                        ────────
Educator Control switch
  → rbacService.toggleContentLock
  → the lock store the app installed
  → dataApi.setLock
  → PUT /api/courses/:id/locks  ── cookie ──→ hooks: identity handle → locals.actor
                                              SvelteKit: origin check (forms)
                                              route: who → what → may they?
                                                can(): the course's own tutors.json
                                              store: service key ────────────────→ tutors_content_locks
                                                                                   (service_role: passes RLS)
student's browser
  anon key → GET tutors_content_locks ───────────────────────────────────────────→ anon: SELECT only
  → contentLocks → cards, tree, search and walls leave the topic out
```

## 1. The click

The lecturer opens **Educator Control** in the course navigation and turns on the switch beside
*Simple Units*. The panel is drawn only for an educator (`isEducator`), but that is a courtesy: a
student who drew it anyway, or wrote the request by hand, would be refused further down. Hiding a
control is never what protects anything.

The switch calls `rbacService.toggleContentLock(route, true)` in `@tutors/rbac`. It changes the
lock on screen at once, so the lecturer sees the card grey out, and asks the **lock store** to
save it. If the store says the change was not saved, the switch goes back and a toast says so
(Rule 0036).

The lock store is handed to `@tutors/rbac` by the app, in `hooks.client.ts`:

```ts
setLockStore(readerLockStore);   // src/apps/reader/src/lib/lock-store.ts
```

Upstream the store lives inside the rbac package and imports two services to do its work, which
makes a platform package depend on services, against the direction every other package keeps.
Here the store lives in the app, the composition root, which may import anything, and the rbac
package only describes what a store must do (`LockStore` in `@tutors/rbac`). That is a deliberate
difference from the mono-repo, and a candidate fix for it.

## 2. The request

The reader's lock store never writes the table. It calls `dataApi.setLock` (`services/data`),
which sends

```http
PUT /api/courses/localhost%3A5173/locks
Content-Type: application/json
Cookie: better-auth.session_data=…

{"loRoute":"/topic/localhost:5173/topic-01","locked":true}
```

`services/data` is the only way browser code reaches the server's data routes. In anonymous mode
(the default, `PUBLIC_ANON_MODE` unset or `TRUE`) it sends nothing at all and answers `null`, so the
lock stays in this browser's localStorage, as on a reader with no database (Rule 0030).

The body is JSON on purpose. A page on another site can make a browser send a form, plain text or
a multipart body to the reader, with the reader's cookie, without asking anyone first. It cannot
send `application/json` without the browser first asking the reader's server whether it may, and
the server answers no such question: it sends no CORS header. So every data route accepts JSON
and nothing else (415 for anything else), and the cross-site forms that can be sent never reach a
route that acts on them (Rule 0038). SvelteKit adds its own check in front: a form post whose
`Origin` is not the reader's is refused with 403 before any route runs. The browser tests post
one from another origin to prove it.

## 3. Who is asking

Every request passes through `hooks.server.ts`: a request logger, the language cookie, the
security headers, and the **identity handle** from `services/identity/sveltekit`.

The identity handle is Better Auth, configured as the mono-repo configures it. Signing in is
GitHub OAuth; the session is a cookie Better Auth encrypts with `PRIVATE_AUTH_SECRET` (JWE), so the
server needs no session table. The handle decrypts it and sets `locals.actor`:

```ts
{ subject: "github:1002", login: "lecturer", name: "…", email: "…", image: "…" }
```

or `null`. A cookie changed in the browser, or made by a server with a different secret, fails to
decrypt and is nobody (Rule 0031). Better Auth's own routes, under `/api/auth`, check the origin
of their requests, and refuse to let a signed-in reader change the GitHub identity the session
names (the update hook in `better-auth.server.ts`). Signing out clears the cookies (Rule 0032).

Nothing after this point asks the request who it is from. The login in `locals.actor` is the only
login the server uses. A `locked_by`, `login` or `github_id` in a request body is ignored (Rule
0033), and tests send them to make sure.

## 4. What, and may they

The route is `src/apps/reader/src/routes/api/courses/[courseid]/locks/+server.ts`. It asks, in
this order:

1. **Who?** `requireUser(locals)`: 401 for nobody.
2. **What?** The course id must look like one (`validate.ts`); the body must be a JSON object of at
   most 64 KB (`readJson`: 415, 413, 400); `loRoute` must be a route, `locked` a boolean (400).
3. **May they?** `authorize(user, "content:lock", { kind: "course", courseId })`: 403 if not.

The third question is answered by `can()` in `lib/server/api/authorization.ts`, the reader's single
authorization module. It does not believe the browser about roles. It fetches the course's own
published `tutors.json`, from the course's host, and reads `enrollment.educators`, the list the
course's author wrote in `enrollment.yaml`. A login on that list is an educator of that course,
and `@tutors/rbac`'s permission table says an educator may `content:lock`.

Which host the server will fetch from is the operator's decision, not the request's. A course id
on Netlify (`my-course`, `my-course.netlify.app`) is read from Netlify; anything else must be named
in `PRIVATE_COURSE_HOSTS`. A course id that names an unlisted host is a course with no educators,
so the answer is 403, and the server has made no request on anyone's behalf. A course whose host
cannot be read answers 503, unless the server read it in the last hour: "not an educator" would be
a guess (Rule 0034). A course read is kept for five minutes.

Upstream this route uses a second, older check (`requireEducator`) that reads only Netlify and
compares logins differently from `can()`. The ladder keeps one check, `can()`, for every route.

## 5. The write

Only now does the route write, through `lib/server/api/store.ts`, with a Supabase client made from
`PRIVATE_SUPABASE_SERVICE_ROLE_KEY` (`service-client.ts`). It upserts one row:

```text
tutors_content_locks (course_id, lo_route, locked, locked_by = the session's login, locked_at)
```

The service key passes every row-level security policy, which is why it is only ever on the server:
`$app/env/private` cannot be imported by browser code (SvelteKit refuses to bundle it), the layer
rules refuse a browser module that reaches any server module (`browser-reaches-no-server-module`,
`private-env-only-on-the-server`), and the browser tests search the built client output for every
secret the test server was started with (Rule 0040). A database client is made in two places only:
the anonymous one in `services/community`, and this one (`database-client-in-two-places`).

## 6. The policy

The tables and their policies are in `operate/supabase/migrations`. Row-level security is on for
every table, and what each role may do is granted explicitly:

| table | anon (the browser's public key) | authenticated | service_role (the reader's server) |
|---|---|---|---|
| `tutors-connect-users` | nothing | nothing | everything |
| `tutors-connect-profiles` | nothing | nothing | everything |
| `tutors-connect-courses` | read | nothing | everything |
| `tutors_content_locks` | read | nothing | everything |

The public key is in every page, so anything it can do, anyone can do. It may read the locks and
the course catalogue, which are public by nature, and write nothing. `authenticated` is a Supabase
Auth role the reader never uses (it signs in with Better Auth), and it is closed anyway. The second
migration ends by checking that no more access remains than this table says, and fails if it does.

`pnpm check` proves all of this without Docker or a network. The migrations run on PGlite, a
Postgres compiled to WebAssembly, starting from the roles and grants a fresh Supabase project has
(`tests/data/schema/supabase-baseline.sql`). Each role then reads, inserts, updates and deletes in
each table, and the same writes go over HTTP with supabase-js and the public key, through a small
PostgREST-shaped server that switches role per request as PostgREST does (Rule 0039). The route
tests use the same database, so "the server wrote nothing" is checked in the table, not on a mock.
`pnpm db:up` starts the real thing, Postgres and PostgREST, in Docker, for anyone who wants to look.

## 7. And back out, to a student

A student's browser asks for the course's locks with the public key (`lock-store.ts`, through
`services/community`'s anonymous client), as every reader does on a course visit. The answer
fills `contentLocks`, and from then on `@tutors/rbac` answers "is this visible?" for the cards,
the course tree, search, the walls and the panels: a locked topic, and everything inside it, is
left out (Rule 0035). In a course with an `enrollment.yaml`, a student's cards wait for the locks,
so a locked card never flashes up. A student who arrives at a locked page by a link or a reload is
sent to the course home once the locks have loaded. The lecturer, whose role came from the same
`educators` list, sees the topic greyed out with an **Unlock** button.

**This is a teaching aid, not access control.** `tutors.json` is public: every locked page is in
it, and anyone can read the file, or turn the check off in their own browser. Upstream hides locked
content in the browser only, and so does the ladder. What a lock protects is a lecturer's pacing.
What the server protects is the lock itself: only the course's educators can set it.

## Trying it

```bash
pnpm dev:signed-in        # the dev server, the stand-in GitHub, two accounts
```

Sign in with GitHub and the stand-in's page offers `lecturer` (an educator of the fixture course,
which lists them in `enrollment.yaml`) and `student`. Use two browsers, or a private window for
the second account. The stand-in is the mono-repo's: the server's calls to github.com are answered
in-process by `src/apps/reader/tests/e2e/oauth-preload.mjs`, which refuses to load unless
`NODE_ENV=test` and the test credentials are set, and the tool refuses to start with
`NODE_ENV=production` (Rule 0042). Data goes to the mono-repo's persistence stub, in memory;
`pnpm db:up` and then `pnpm dev:signed-in --db` keep it in Postgres instead, behind its policies.

## Deliberately crude, and which rung fixes it

**A lock is visible in the course file.** It hides a topic from a student's reader, not from a
student. No rung changes this: a course that must be private is published privately.

**A new lock reaches a student at their next course visit.** The student's reader reads the locks
when the course opens, so a student already reading sees a new lock when they reload or come
back. Rung 8 brought Realtime, for presence and Tutors Live; upstream does not use it for locks,
and neither does rung 8.

**An educator's role can be five minutes old.** The server keeps a course's educator list for five
minutes, and for an hour while the course's host is unreachable, so removing a lecturer from
`enrollment.yaml` takes effect within five minutes. No rung changes this; upstream is the same.

**A session cannot be ended from the server.** The session is the encrypted cookie, valid for 30
days from the last visit. Signing out clears it in that browser; there is no list of sessions to
revoke one from. Upstream is the same, and no rung adds one.

**Sign-in has stand-ins.** `pnpm dev:signed-in` signs anybody in as one of two test accounts, and
keeps its data in memory. A deployment needs a GitHub OAuth app, a Supabase project and the
variables in `.env.example`; rung 10's `operate/` brings the deployment.

**"My courses" is still the front door.** The server now keeps the courses a signed-in reader has
visited (`/api/profile`), but `/` still opens the default course. Upstream's list of courses comes
with the catalogue at rung 10.

**The server says little about itself.** Requests are logged to standard output, one line each,
with a request id. Metrics, error reporting and their transport are rung 10's.

**Nobody else was here.** Until rung 8 two people on the same page could not see each other.
Rung 8 brought presence and Tutors Live; docs/the-ports.md follows them.
