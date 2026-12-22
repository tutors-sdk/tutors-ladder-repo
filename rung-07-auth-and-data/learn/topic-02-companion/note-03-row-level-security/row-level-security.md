---
icon:
  type: mdi:database-lock-outline
  color: 00979b
---

# Row-level security and the server/client boundary

Where a decision is made decides who can change it.

## Two sides of a line

A web application runs in two places. Code in the **browser** runs on the user's machine: they can
read it, change it and replace it, and anything it holds, they hold. Code on the **server** runs on
a machine the operator controls. The line between them is the most important boundary in the
system, and the rule for it is short: *a decision the user must not be able to change is made on
the server, and a secret the user must not have never crosses to the browser.*

Frameworks that build both sides from one code base, as SvelteKit does, make the line easy to
cross by accident: a shared module imported from a page is bundled into the browser, with whatever
it imports. Rung 7 guards the line in several ways at once, so one mistake is not enough:

- SvelteKit refuses to bundle `$app/env/private`, the server's own variables, into browser code;
- the layer rules `browser-reaches-no-server-module` and `private-env-only-on-the-server` in
  `.dependency-cruiser.cjs` refuse any browser module that could reach a server module, however
  indirectly;
- `database-client-in-two-places` allows a database client in only two places;
- the browser tests search the built client files for every secret the test server was started
  with (Rule 0040).

This is **defence in depth**: independent checks, each of which would catch the mistake alone.

## Keys with different powers

The database is Postgres, reached through PostgREST in the Supabase style. Two keys matter.

- The **public key** (`PUBLIC_SUPABASE_ANON_KEY`) is in every page. Anything it can do, anyone can
  do. It acts as the `anon` database role.
- The **service key** (`PRIVATE_SUPABASE_SERVICE_ROLE_KEY`) acts as `service_role`, which passes
  every policy. It lives only on the reader's server, in `src/apps/reader/src/lib/server/api/service-client.ts`.

So the design is: the browser reads what is public with the public key, and every write goes
through a server route that first checks the session and the role, then writes with the service
key. Because the service key passes every policy, the server's own code must scope each query by
hand, by the session's login or the course id; `store.ts` says so in its opening comment.

## Row-level security

Ordinary SQL privileges say which roles may touch a *table*. **Row-level security** (RLS) adds
policies that say which *rows* a role may see or change, written as conditions Postgres checks on
every query. Turned on with no policy, it shows nothing: a fail-safe default.

Rung 7's migrations turn RLS on for all four tables, revoke everything from `anon`,
`authenticated` and `PUBLIC`, and then grant back only what is meant: `anon` may read the content
locks and the course catalogue, which are public by nature, through a `SELECT` grant and a read
policy on those two tables, and write nothing; `authenticated`, a
Supabase Auth role the reader never uses, may do nothing; `service_role` may do everything. The
second migration, `operate/supabase/migrations/20261216000100_reader_table_access.sql`, ends by
checking that no more access remains than that, and fails if it does.

RLS is valuable even here, where the browser never writes. It is the last line: if a key leaks or
a route is wrong, the database still refuses what the policy does not allow.

## Proving the policy

A policy nobody tests is a hope. Rung 7 runs the migrations on PGlite, a Postgres compiled to
WebAssembly, starting from the roles and grants a fresh Supabase project has
(`tests/data/schema/supabase-baseline.sql`). Each role then tries to read, insert, update and
delete in each table, directly and over HTTP through a small PostgREST-shaped server (Rule 0039).
The route tests use the same database, so "the server wrote nothing" is checked in the table.
All of it runs inside `pnpm check`, with no Docker and no network.

## Read further

- The PostgreSQL documentation, the chapter on row security policies, and the `GRANT` reference.
- The Supabase documentation on row level security and on API keys.
- The SvelteKit documentation on server-only modules and environment variables.
- The OWASP Application Security Verification Standard (ASVS), its access control requirements.
