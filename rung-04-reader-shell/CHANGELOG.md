# Changelog

Every change to this rung that a user of it would notice, newest first. The form is
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the version follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as `docs/the-release.md` defines it
for this rung.

## [Unreleased]

## [1.0.0] - 2026-12-22

The first release of rung 4: a browser reads `tutors.json`, and a build step arrives with it.

### Added

- `@tutors/reader`, a SvelteKit single-page app built by Vite with the static adapter, which
  fetches a course's `tutors.json` and draws the course home page with Tailwind, Skeleton and
  the Tutors UI components it needs. `?course=` points it at any published course.
- `@tutors/course`, which fetches, caches and decorates `tutors.json` for the browser, and
  `@tutors/ui-primitives`, `@tutors/ui-navigators` and `@tutors/ui-components` at their final
  paths.
- `pnpm dev`, `pnpm build:reader` and `pnpm preview`; `pnpm generate:reader-course` builds a
  fixture course into the reader's `static/` folder.
- The rung's version in the reader's footer, in the one element marked
  `data-tutors-build="version"`.
- `tutors website`, `tutors build`, `tutors validate` and `tutors --version`, as on rung 3.
- A `component` test project in happy-dom, Playwright tests of the built reader
  (`pnpm test:e2e`), and Rules 0014 to 0016 for the home page.
- dependency-cruiser rules that keep Node builtins and the generator out of browser code.
- `pnpm release:check`, `pnpm release:pack` and `pnpm release:record`, as on rung 3, with the
  root carrying the only version and `packageManager` pinned to pnpm 11.24.0. `release:pack`
  also builds the reader once and ships that build as `tutors-rung-04-reader-<version>.zip`,
  with a manifest of every file in it, its size and its SHA-256. `CHANGELOG.md` and `LICENSE`.
