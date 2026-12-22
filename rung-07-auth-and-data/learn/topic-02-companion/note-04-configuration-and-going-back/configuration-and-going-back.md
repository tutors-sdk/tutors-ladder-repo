---
icon:
  type: mdi:backup-restore
  color: 00979b
---

# Configuration, migrations and going back

A server has settings and a database has a shape. Both outlive any one release, and a release must
be able to step back.

## Configuration lives outside the code

The same built server runs on a laptop, in a test and in a deployment. What differs is its
**configuration**: which database, which OAuth app, which secrets. The Twelve-Factor App puts the
principle plainly: keep configuration in the environment, separate from the code, so one build can
be deployed anywhere and no secret is committed.

Rung 7 follows this. Every variable the reader reads is named in one table, the **environment
contract** in `src/platform/app-config/src/env-contract.js`, with whether it is public or secret
and whether a deployment needs it always, only when sign-in is on, or never. `.env.example` lists
them with no values; the real `.env` is ignored by git. Two things read the contract: SvelteKit's
configuration, so code can only read a variable that is listed, and the server's start-up, which
logs one error naming any required variable that is missing. A contract like this turns "it works
on my machine" into a check: a deployment either provides what the table says, or is told exactly
what is missing. Defaults matter too: with `PUBLIC_ANON_MODE` unset the reader is anonymous, so
forgetting to configure sign-in leaves it working and closed, not open.

## Migrations change the shape, in order

A database's schema changes over time, and every copy of it (a developer's, the tests', a
deployment's) must arrive at the same shape. A **migration** is one ordered, versioned step from
one shape to the next, kept in the repository and applied by a tool that records which steps have
run. Rung 7 has two, in `operate/supabase/migrations/`, named by timestamp so their order is their
name: the first creates the four tables, the second sets who may do what to them. The same files
build the test database on PGlite, the local stack that `pnpm db:up` starts, and a real project.

## Going back

Rolling back code is usually easy: deploy the previous build. Rolling back data is not: a migration
that drops a column cannot be undone once rows have been written without it. So the safer rule is
that **each migration must leave the previous release working**. Then the previous build can be
redeployed at any time against the new schema, and going back is a code change only.

The standard way to keep that rule while still making breaking changes is **expand and contract**
(also called parallel change). First *expand*: add the new table, column or grant beside the old
one, and release code that can use both. Then, once nothing old depends on it, *contract*: remove
the old path in a later migration. Upstream Tutors reached its current grants this way, because it
moved writes from the browser to the server while older browsers were still in use. The rung's
second migration says so in its opening comment, and explains why the ladder, with no older browser
to keep working, starts from the end state.

## The release idea for this rung

The ladder's release design gives rung 7 one release idea: *configuration, migrations and going
back*. A release of rung 7 checks the environment contract; holds that a migration leaves the
previous release working, so going back is possible; answers `/version` with the release, the
commit and the build date, and nothing else, so an operator can see what is running; and treats
the built server as the artefact that is released. In the ladder these are reached through
`pnpm release:check` and `pnpm release:pack`, and described in `docs/the-release.md`; read those
for what the rung actually does.

The common thread is that a release is something you can identify, configure from outside, and
step back from. Each of those is cheap to design in early and expensive to add after an incident.

## Read further

- *The Twelve-Factor App*, especially factor III, Config.
- Scott Ambler and Pramod Sadalage, *Refactoring Databases: Evolutionary Database Design*.
- Jez Humble and David Farley, *Continuous Delivery*.
- Michael Nygard, *Release It!*
