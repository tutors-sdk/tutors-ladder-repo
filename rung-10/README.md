# Tutors rung 10 — concern-first platform

This is the rung-10 migration workspace: the Tutors mono repo arranged by responsibility under
`src/`, with operations and deployment assets under `operate/`. Workspace package names and
package-level exports are retained so the original apps and packages can resolve each other
without changing their public API.

## Current state

The full source tree is now present: format and authoring packages, the reader and its course
route/service/component flow, the other four apps, community and platform libraries, tests,
repository tooling, and operational assets. Root workspace configuration and a fresh lockfile
cover the new paths. This is the structural port stage; path-sensitive scripts, deployment
workflows, and integration/build gates still need to be adapted and brought green before rung 10
is considered complete.

The reader app is at `src/reading/apps/reader`; its `(course-reader)/course/[courseid]` route and
`CourseService` implementation are preserved from the mono repo. See [MIGRATION.md](./MIGRATION.md)
for the source-to-target map and remaining migration work.
