# Tutors rung 10

Rung 10 reorganizes the Tutors platform by responsibility while preserving workspace package names:
applications under `src/apps`, the course model and authoring tools under `src/course`, reusable
client components under `src/ui`, behavior and integrations under `src/services`, and shared
infrastructure under `src/platform`.

This is a structural migration from the mono repo. See [MIGRATION.md](./MIGRATION.md) for the
package map and outstanding path-sensitive tooling work.

The architecture of this snapshot, in C4 diagrams, its layering and the design decisions behind it, is in [docs/architecture.md](docs/architecture.md).

## Status: not yet a working rung

Rungs 1 to 4 each pass their own `pnpm check`. This one does not, and it is honest to say so
before you clone it. What does not run yet:

- **Tests.** `vitest.config.ts` imports `./vitest.aliases`, which the migration did not bring
  across, so `pnpm test` stops before it runs a test.
- **App type checks.** `pnpm check:apps` builds the UI packages and then runs `svelte-check` in
  each app; every app fails it. The reader alone reports 31 errors.
- **Layers.** `pnpm check:layers` reports import cycles through
  `src/course/model/src/types/learning-objects.ts`, `src/ui/themes/src/events/festive.svelte.ts`
  and `src/ui/components/src/structure/LoContext.svelte`, and reports the last again in the
  copies `pnpm build:ui` writes to `dist/` and `.svelte-kit/`, which the rules do not exclude.

`pnpm build:ui` does work: the UI packages export from `dist/`, and it regenerates that folder,
which is therefore no longer committed. The engine field also asks for Node 26.13 or later,
where the other rungs ask for 24.

Rather than repair this tree piece by piece, rung 10 will be regenerated from the restructured
mono-repo, so that it is the real repository in the target layout rather than an approximation
of it. Until then, read it for its shape, not as a runnable reference.
