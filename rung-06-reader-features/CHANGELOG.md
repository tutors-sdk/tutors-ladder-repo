# Changelog

Every change to this rung that a user of it would notice, newest first. The form is
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the version follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as `docs/the-release.md` defines it
for this rung.

## [Unreleased]

## [1.0.0] - 2026-12-22

The first release of rung 6: the reader adapts to its reader.

### Added

- Preferences: a theme, light or dark, a code style, a reading width and one of six languages,
  each stored in the browser and read back on the next visit. A stored value the reader does not
  offer falls back to its default.
- The course navigation column, with a lab's steps, the course tree, the course's calendar and
  search; the Resources page links the walls.
- `@tutors/i18n` with every message in English, French, German, Italian, Spanish and Irish,
  `@tutors/themes` with seven themes, and `@tutors/a11y` with a focus trap, announcements and
  reduced motion.
- axe on every kind of page in light, dark and high contrast, and the tree, menus, sidebar and
  calendar by keyboard, in the browser tests. Rules 0022 to 0029.
- The rung's version in the footer, in the one element marked `data-tutors-build="version"`,
  after the translated "Tutors v:".
- `tutors website`, `tutors build`, `tutors validate` and `tutors --version`, as on rung 5.
- `pnpm release:check`, `pnpm release:pack`, `pnpm release:verify` and `pnpm release:record`, as
  on rung 5: the root carries the only version, `packageManager` pins pnpm 11.24.0, and the
  reader is built once, shipped with a manifest and tested as shipped. The keys the reader stores
  in the browser, with the values each accepts, and the message keys join the contract
  `release:check` compares with the last release: one removed or renamed needs a major release,
  one added a minor.
- A test that the preferences the last release stored still load, read from its record in
  `reports/released/`, or before a first release from `tests/upgrade/preferences.json`.
- `release:check` refuses a release unless the test that every language has every message and
  the compiler's accessibility checks ran and passed. `release:verify` refuses unless the axe
  sweep ran against the archive and passed. `CHANGELOG.md` and `LICENSE`.
