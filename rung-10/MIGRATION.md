# Rung 10 migration map

The target is the complete Tutors mono repo organized under `src/` by responsibility. A move
keeps upstream workspace package names and public exports. Product behavior is retained while
filesystem ownership and workspace tooling are adapted.

## Target tree

```text
src/
  format/       types · model · rules · validator app
  authoring/    generator · CLI · creation tools
  reading/      course · UI · themes · reader · catalogue
  community/    realtime · connect · live app
  platform/     identity · RBAC · i18n · logger · metrics · privacy · time app
operate/        Supabase · deploy · services · observability · release
 tests/         product, contract, architecture, assurance and integration tiers
tools/          generators and repository checks
```

## Package moves

| Upstream location | Rung 10 location | Status |
|---|---|---|
| `packages/jsr/types`, `model`, `course-rules` | `src/format/*` | copied; package names retained |
| `apps/validator` | `src/format/apps/validator` | copied |
| `packages/jsr/gen`, `tutors`, `tutors-lite`, `tutors-cli`, `create` | `src/authoring/*` | copied |
| `packages/npm/tutors` | `src/authoring/npm/tutors` | copied |
| `packages/jsr-forward` | `src/authoring/jsr-forward` | copied; Deno forwarding entrypoints retained |
| `packages/svelte/course`, `quiz`, `themes`, `ui-*` | `src/reading/*` | copied |
| `apps/reader`, `apps/catalogue` | `src/reading/apps/*` | copied; reader route and course service retained |
| `packages/jsr/realtime`, `packages/svelte/community`, `connect`, `realtime-supabase` | `src/community/*` | copied |
| identity, app-config, data-api, runes and shared platform utilities | `src/platform/*` | copied |
| `apps/live` | `src/community/apps/live` | copied |
| `apps/time` | `src/platform/apps/time` | copied |
| `deploy`, `services`, `observability`, `supabase`, `release` | `operate/*` | copied |
| `tests` | `tests` | copied |
| `scripts` | `tools/scripts` | copied; path-sensitive scripts need adaptation |
| `docs`, `guides`, `.github` | same root locations | copied; links/workflows need review |

## Migration order and gates

1. Establish the concern-based workspace and carry over package APIs. Done structurally.
2. Preserve the reader's actual `(course-reader)/course/[courseid]` route, `CourseService`, and
   component path. Source is present; build and runtime verification remain.
3. Carry across the platform/community packages and remaining apps. Source is present; validate
   package builds and refine ownership where app boundaries overlap concerns.
4. Carry across deploy, database, observability, release, and repository automation. Source is
   present; adapt path-sensitive configuration and validate it in this layout.
5. Restore the complete type, architecture, contract, browser, security, and release gates.

Rung 10 is complete only when all five apps and their supporting operations build and their
relevant gates pass. The current commit is a structural migration baseline, not a completion claim.
