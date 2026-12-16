# Tutors rung 10

Rung 10 reorganizes the Tutors platform by responsibility while preserving workspace package names:
applications under `src/apps`, the course model and authoring tools under `src/course`, reusable
client components under `src/ui`, behavior and integrations under `src/services`, and shared
infrastructure under `src/platform`.

This is a structural migration from the mono repo. See [MIGRATION.md](./MIGRATION.md) for the
package map and outstanding path-sensitive tooling work.
