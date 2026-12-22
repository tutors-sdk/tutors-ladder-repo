---
icon:
  type: mdi:map-marker-path
  color: "#00979b"
---

# A tour of the code

A reading order for an afternoon. Paths are from the rung's folder, `rung-08-live/`.

## Before you start

```bash
pnpm install --frozen-lockfile
pnpm check       # types, layers, dead code and every test; no Docker, no account, no network
```

## 1. The requirements

Read `tests/bdd/features/realtime.feature` first. Its Rules, 0044 to 0050, state the gateway's
budget, backoff, ceiling and teardown in plain sentences, each with a rationale. Then
`presence.feature`, `dynamic.feature` and `apps.feature`. The requirement comes before the code on
every rung, and this rung is no different.

## 2. The port and its gateway

`src/services/community/realtime/src/index.ts` is under three hundred lines and is the heart of the
rung. Read the `RealtimeAdapter` interface (two calls), then `jitteredBackoff`, then
`createRealtimeGateway`. Ask, as you read, which of its rules would be lost if each adapter had to
implement them itself.

Then read the adapter, `src/services/community/realtime-supabase/src/index.ts`. It is 34 lines. It
translates calls and statuses and holds no policy, which is what an adapter should do.

`src/services/community/src/services/realtime.ts` is where the choice is made: the Supabase adapter
when a project is configured and the reader is signed in, `offlineAdapter` otherwise.

## 3. The tests that drive the real gateway

`tests/support/memory-realtime.ts` is the in-memory adapter. A test can make a channel fail, stop
confirming joins, or deliver a message as if another client had sent it. `tests/bdd/steps/realtime.steps.ts`
uses it to prove Rules 0044 to 0050 against the gateway a browser runs. Run them alone:

```bash
pnpm exec vitest run tests/bdd/steps/realtime.steps.ts
```

## 4. Presence, from the page to Live

Follow one page view:

1. `src/services/community/src/services/presence.svelte.ts`, `sendLoEvent`.
2. `src/apps/reader/src/routes/api/presence/+server.ts`, which stores the row.
3. `src/apps/reader/src/routes/api/live/activity/+server.ts` and
   `src/services/community/src/services/live-activity.server.ts`, which ask the database which
   topics are watched and publish only to those.
4. `src/services/community/src/services/live.svelte.ts`, which Tutors Live listens with.

`docs/architecture.md`, section "A student's page reaches the lecturer", draws the same path as a
sequence diagram.

## 5. The second application

Open `src/apps/live/src/routes/+page.svelte` and `[courseid]/+page.svelte`, then search their
imports. Apart from Svelte and the component library, every one is a `@tutors/...` package; none
is the reader. The rule that holds it is
`apps-import-no-other-app` in `.dependency-cruiser.cjs`.

## 6. Run it

```bash
pnpm dev               # anonymous reader on :5173; topic 3 holds the quiz, notebook and whiteboard
pnpm dev:signed-in     # signed in with a stand-in GitHub, as lecturer or student
```

In a second terminal, Tutors Live on :5175, reading the same local stub:

```bash
PUBLIC_ANON_MODE=FALSE PUBLIC_SUPABASE_URL=http://localhost:6173 \
PUBLIC_SUPABASE_ANON_KEY=stand-in PUBLIC_READER_ORIGIN=http://localhost:5173 pnpm dev:live
```

Sign in as `student`, open a few pages, then open Live. Locally there is no broker, so Live shows
the stored activity, up to a minute behind. `pnpm test:e2e` drives the same journey in Chromium;
`tests/e2e/signed-in/live.spec.ts` follows a student into Live.

## 7. Then

Read `docs/the-ports.md` end to end, and its last section, "Deliberately crude, and which rung
fixes it".
