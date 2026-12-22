---
icon:
  type: mdi:lock-outline
  color: 00979b
---

# What rung 7 adds

A server, an account and a database, and the one feature that needs all three.

## One feature

Until rung 6 the reader was a set of files that a browser ran. Rung 7 gives it a server, and with
the server, one feature: **a lecturer locks a topic, and students stop seeing it.** Every new piece
in the rung is there because the lock needs it:

- **someone to be somebody**: a reader signs in with GitHub, through Better Auth;
- **a role**: a login listed in the course's own `enrollment.yaml`, as published in `tutors.json`,
  is an educator of that course;
- **a write only the server may make**: the lock is saved by the reader's server, with a key only
  it holds;
- **a table to keep it in, and a policy on that table**: Postgres keeps the lock behind row-level
  security, and every student's reader may read it, and nothing more.

Anonymous reading is still the default. `pnpm dev` needs no account, no database and no network,
as on every rung below.

## Where it lives

The reader, `src/apps/reader/`, now has server code beside its pages:

- `src/hooks.server.ts` runs on every request: the request logger, the language cookie, the
  security headers and the identity handle that turns a session cookie into `locals.actor`.
- `src/lib/server/api/` holds the server's decisions: `authorization.ts` (the single `can()`
  check), `validate.ts`, `http.ts`, `store.ts` and `service-client.ts` (the only client made with
  the service key).
- `src/routes/` gains five server routes: `actor`, `api/me`, `api/profile`, `api/courses/visit`
  and `api/courses/[courseid]/locks`, plus Better Auth's own routes under `/api/auth`.
- `src/lib/lock-store.ts` is the lock store as the browser sees it; `hooks.client.ts` hands it to
  `@tutors/rbac`.

Six platform packages arrive under `src/platform/`: `app-config` (the environment contract, in
`src/env-contract.js`), `identity` (the `Actor` every package speaks of), `logger`, `privacy` (what
each table holds about a person), `rbac` (roles, permissions and which content is locked) and
`runtime` (the server's clock). Four service packages arrive under `src/services/`: `identity/connect`
and `identity/sveltekit` (Better Auth, and only there), `data` (the browser's only way to the
server's data routes) and `community` (the browser's anonymous database client, and nothing else).

The database is in `operate/supabase/`: two migrations in `migrations/` create four tables and the
grants and policies on them, and `compose.yaml` is the optional local stack that `pnpm db:up`
starts in Docker.

## How it is checked

The requirements are Rules 0030 to 0043, in `tests/bdd/features/identity.feature`,
`access.feature`, `data.feature` and `locks.feature`. `tests/security/routes.test.ts` asks every
writing route as nobody, as a student and as a lecturer, and checks the tables afterwards. The
migrations and policies run on PGlite, a Postgres compiled to WebAssembly, so `pnpm check` proves
them with no Docker and no network. Four new layer rules in `.dependency-cruiser.cjs` guard the
server boundary, among them `browser-reaches-no-server-module` and
`private-env-only-on-the-server`.

## What the lock is not

The lock is a teaching aid, not access control. `tutors.json` is public, every locked page is in
it, and a student can read the file. What a lock protects is a lecturer's pacing. What the server
protects is the lock itself: only the course's educators can set it. The rung's own account of
this is `docs/the-server.md`, section 7.
