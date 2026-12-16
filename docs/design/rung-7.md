# Rung 7 design: an account, a server and a database

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** who is reading, and what may they see? **Adds:** a server boundary,
authentication, authorization, row-level security.

```text
rung-7/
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
