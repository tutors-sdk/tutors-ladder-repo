# Rung 7 design: an account, a server and a database

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** who is reading, and what may they see? **Adds:** a server boundary,
authentication, authorization, row-level security.

```text
rung-07-auth-and-data/
├─ src/
│  ├─ apps/reader/src/
│  │  ├─ hooks.server.ts · lib/server/api/     stores, validation, authorization
│  │  └─ routes/                               (auth)/ · api/me · api/profile ·
│  │                                           api/courses/visit · api/courses/[courseid]/locks
│  ├─ platform/                                + app-config · runtime · logger · identity · rbac · privacy
│  └─ services/
│     ├─ identity/                             connect/ · sveltekit/
│     ├─ data/                                 the only way browser code reaches personal data
│     └─ community/                            only the anonymous database client
├─ operate/supabase/                           migrations · local stack
└─ tests/security/                             routes, access rules and RLS
```

One feature runs the whole height: **a lecturer locks a topic and students stop seeing it.** It
needs identity, a role, a server-side write, a table and a policy, so each piece has a reason.

- `pnpm dev` still needs nothing: anonymous mode is the default.
- `pnpm dev:signed-in` uses the mono-repo's stand-in GitHub, so no OAuth app is needed.
- `pnpm db:up` starts a local database in Docker, and is optional.

**Proof**

- Migrations and policies run on PGlite inside `pnpm check`.
- Each writing route is tested as anonymous, student and lecturer.
- New layer rules: no database client in browser code, and the identity provider only in its adapter.

**Leaves open:** two people on the same page cannot see each other.

## As built

Built as designed: one feature, the content lock, from sign-in to policy. The requirements are
Rules 0030 to 0043 in `rung-07-auth-and-data/tests/bdd/features/{identity,access,data,locks}.feature`, and
`rung-07-auth-and-data/docs/the-server.md` follows a lock through every layer. Deviations from the design, and
from the mono-repo, each recorded where it is made:

**From the design**

- `tests/security/` holds the route matrix (`routes.test.ts`) and what the tests run on: a migrated
  PGlite, a PostgREST-shaped server over it that switches role per request, a course host, and the
  identity handle driven with the stand-in GitHub. The access-rule and RLS proofs are the BDD steps
  that bind `access.feature` and `data.feature`.
- `pnpm db:up` runs Postgres, PostgREST and a small gateway, not the Supabase CLI's full stack,
  on port 54421 rather than Supabase's 54321, so it runs beside a Supabase CLI project. Its keys are
  minted from a secret labelled as a test secret (`tools/supabase-keys.ts`).
- The browser tests run the same build twice: anonymous, where every rung 6 browser test runs
  unchanged, and signed in (`node tools/dev-signed-in.ts --built`). The built server is served
  through a small front that sets the request's scheme, as upstream's Caddy does in front of
  adapter-node, so the origin checks see `http://localhost`.
- Two layer rules were added beyond the two designed: `browser-reaches-no-server-module` (anything
  reachable from a page, layout or the client hooks) and `private-env-only-on-the-server`.
- `platform/metrics` is not here: it moved to rung 10 with error transport. `platform/i18n` came at
  rung 6. "My courses" stays the simple front door; the server keeps the list (`/api/profile`).

**From the mono-repo**

- One educator check. The lock route asks `can()`, the authorization module every other route
  uses, rather than the older `requireEducator`, which reads only Netlify and compares logins
  differently.
- `@tutors/rbac` imports no service. Upstream its lock store imports `services/community` and the
  data client, against the area direction; here the app installs the store (`setLockStore`) from
  `src/apps/reader/src/lib/lock-store.ts`. A candidate fix for the mono-repo.
- The migrations start from upstream's end state (anon may read locks and the catalogue, and write
  nothing) rather than the expand-and-contract path upstream needed for its earlier browsers. The
  second migration fails if more access remains than it intends.
- The privacy inventory names the tables and columns the migrations create, and a Rule holds it to
  the schema. Upstream's names tables and columns that do not exist.
- Trimmed from Educator Control: the enrollment export, the Moodle sync and "show locked content to
  students". Trimmed from the profile menu: presence and sentiment (rung 8). Trimmed from the data
  API: every route the lock does not need.
- `PUBLIC_ANON_MODE` unset means anonymous, so `pnpm dev` needs nothing. Upstream it means signed in.
- Fixes, each marked "Ladder change" where it is made: a student who opens a locked page directly
  is sent home once the locks load (upstream checks only after an in-app navigation, before they
  have loaded); a locked card fades its picture, not its words, which kept failing axe's contrast
  check; the sign-in page has a `main` landmark; the profile button shows an initial when the
  avatar cannot load; the toast has no action button, and its close label is translated.
- Type-only changes so the root typecheck passes under Node's module resolution: a few casts in
  the Better Auth adapter, `./$types.js` imports, and `$app/env/*` stand-ins for tests.
