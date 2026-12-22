---
icon:
  type: mdi:map-marker-path
  color: 00979b
---

# A guided tour

A reading order through the code, following one lock, and how to run it.

## Run it first

From `rung-07-auth-and-data/`:

```bash
pnpm install
pnpm dev              # anonymous, as on rung 6, on http://localhost:5173
pnpm dev:signed-in    # sign-in on, a stand-in GitHub and an in-memory database
```

`pnpm dev:signed-in` needs no setup. Its stand-in GitHub offers two accounts: `lecturer`, an
educator of the fixture course (listed in `tests/fixtures/minimal-course/enrollment.yaml`), and
`student`. Sign in as `lecturer` in one browser and `student` in a private window. Open **Educator
Control** in the course navigation as the lecturer, lock a topic, then reload the student's page:
the topic has gone. Every secret the tool uses is a labelled test value, and it refuses to start
with `NODE_ENV=production`.

## Read it in this order

Start with `docs/the-server.md`. It is the map; the files below are the territory, in the order a
lock passes through them.

1. **The switch.** `src/apps/reader/src/lib/lock-store.ts` is the lock store the browser uses, and
   `src/apps/reader/src/hooks.client.ts` hands it to `@tutors/rbac` with `setLockStore`. Notice that
   the platform package only describes what a store must do; the app supplies one.
2. **The request.** `src/services/data/` is the only way browser code reaches the server's data
   routes. In anonymous mode it sends nothing.
3. **Who is asking.** `src/apps/reader/src/hooks.server.ts`, then
   `src/services/identity/sveltekit/src/better-auth.server.ts`. The session cookie becomes
   `locals.actor`, or `null`. Nothing later asks the request who it is from.
4. **What, and may they.** `src/apps/reader/src/routes/api/courses/[courseid]/locks/+server.ts`
   asks three questions in order: who (401), what (400, 413, 415), may they (403). The third is
   `can()` in `src/apps/reader/src/lib/server/api/authorization.ts`, which reads the course's
   educators from its published `tutors.json`.
5. **The write.** `src/apps/reader/src/lib/server/api/store.ts` and `service-client.ts`. This is
   the only place the service key is used.
6. **The policy.** `operate/supabase/migrations/`, two SQL files. The second states, in a comment
   at the top, what each database role may do to each table, and ends by checking that no more
   access remains than that.
7. **The boundary rules.** The four rung 7 rules near the end of `.dependency-cruiser.cjs`, each with
   a comment saying why.

Then read the tests that hold all of this:

- `tests/bdd/features/identity.feature`, `access.feature`, `data.feature` and `locks.feature`:
  Rules 0030 to 0043, the requirements in plain sentences;
- `tests/security/routes.test.ts`: every writing route, asked by everyone, with every kind of
  body, checked on the tables themselves;
- `tests/e2e/signed-in/locks.spec.ts` and `build.spec.ts`: the lock journey in two browsers, and a
  search of the built bundle for the server's secrets.

## Check it

```bash
pnpm check            # types, layers, dead code and every vitest test; no Docker, no network
pnpm test:e2e         # build, then drive the reader in Chromium, anonymous and signed in
```

If you have Docker, `pnpm db:up` starts Postgres and PostgREST with every migration applied, and
`pnpm dev:signed-in --db` keeps the signed-in reader's data there. `pnpm db:down` stops it and
throws its data away.

## Try one change

In the locks route, pass `setLock` (in `src/apps/reader/src/lib/server/api/store.ts`) a
`locked_by` read from the request body instead of the session's login. Run `pnpm check` and see which test refuses it, and why.
Put it back afterwards.

`docs/architecture.md` has the C4 diagrams, the data model and the design decisions behind each
choice; read it once the path above makes sense.
