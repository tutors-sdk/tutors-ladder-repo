# Rung 8 design: live and dynamic learning objects

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** what changes when the content, or the class, is live? **Adds:** a port with
adapters, optimistic updates, a second application.

```text
rung-8/src/
├─ apps/
│  ├─ live/                                    who is reading what, now
│  └─ reader/…/quiz · notebook · whiteboard/   + api/presence · api/live/activity · api/whiteboard
├─ course/quiz/                                parsing and scoring
├─ services/community/                         presence · realtime/ (port) · realtime-supabase/ (adapter)
└─ ui/components/src/
   ├─ content/quiz · notebook · whiteboard/
   └─ time/                                    only the cards the live app shows
```

- The three kinds deferred since rung 1 now render, so L5's "held for rung 8" list becomes empty.
- `apps/live` proves the package boundaries: a second app built from the same parts, never
  importing the first.
- **Known limit:** the mono-repo has no local realtime broker. Without Supabase the app uses the
  existing `offlineAdapter`; seeing two browsers interact needs a Supabase project. Tests drive the
  real gateway through an in-memory adapter.

**Proof**

- The gateway is tested for ordering, rate budget, reconnection and refused topics.
- A failed optimistic update rolls back.
- A layer rule forbids app-to-app imports.

**Leaves open:** many checks now guard the code, and nothing guards the checks.
