# Rung 10 structure

Rung 10 organizes source by responsibility while preserving workspace package names. Registry-specific JSR
forwarding packages are omitted; course code remains available under its domain folders.

```text
src/
  apps/
    cli/ · reader/ · catalogue/ · validator/ · live/ · time/
  course/
    types/ · model/ · rules/ · generator/ · creation/ · quiz/
  ui/
    primitives/ · components/ · navigation/ · themes/ · accessibility/ · tours/
  services/
    course/ · data/ · time/
    community/ (community, realtime, realtime-supabase)
    identity/ (connect, SvelteKit adapter)
  platform/
    app-config/ · identity/ · localization/ · logging/ · metrics/ · privacy/ · access-control/ · state/ · runtime/
```

## Placement rules

- `apps` contains runnable product entry points. The CLI composes course and platform packages.
- `course` owns course types, model, rules, generation and creation.
- `ui` contains reusable browser-facing Svelte components, navigation and visual foundations.
- `services` contains behavior and integrations consumed by UI and apps; packages may run in the browser or
  server unless an entry point is explicitly marked server-only.
- `platform` contains shared infrastructure used across product areas. Identity contracts live here; the
  SvelteKit adapter and user connection service live in `services/identity`.

Workspace package names remain unchanged so package imports continue to work after moving directories.
Root tooling, deployment workflows and some assurance scripts still contain mono-repo path assumptions and
need follow-up adaptation before all repository gates can run from rung 10.
