# Changelog

Every change to this rung that a user of it would notice, newest first. The form is
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the version follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as `docs/the-release.md` defines it
for this rung.

## [Unreleased]

## [1.0.0] - 2026-12-22

The first release of rung 5: every card navigates.

### Added

- A typed route for each kind of page a card leads to: `/course`, `/topic`, `/lab`, `/note`,
  `/tutorial`, `/talk`, `/paneltalk`, `/video` and `/wall`, each carrying the course id, so
  following a link, reloading or sharing a page keeps the course.
- `@tutors/course` reads topics, labs, learning objects and walls, with a lab's steps, Shiki,
  Marp and Mermaid; `@tutors/runes` shares the current course, learning object and lab step.
- The mono-repo's three layers of components at their names, the secondary navigator,
  breadcrumbs, the footer, an error page, and `sanitize` (DOMPurify) for course HTML.
- The rung's version in the footer, in the one element marked `data-tutors-build="version"`.
- `tutors website`, `tutors build`, `tutors validate` and `tutors --version`, as on rung 4.
- Rules 0017 to 0021 for navigation, and Playwright tests that follow the cards offline.
- `pnpm release:check`, `pnpm release:pack` and `pnpm release:record`, as on rung 4: the root
  carries the only version, `packageManager` pins pnpm 11.24.0, and the reader is built once
  and shipped with a manifest. The reader's routes join the contract `release:check` compares
  with the last release: a route removed or reshaped needs a major release, one added a minor.
- `pnpm release:verify`, which runs the browser tests against the reader's archive in
  `release-artefacts/`, served as plain files by `tools/release/serve.ts`, instead of against a
  build of their own. `CHANGELOG.md` and `LICENSE`.
