# Changelog

Every change to this rung that a user of it would notice, newest first. The form is
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the version follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as `docs/the-release.md` defines it
for this rung.

## [Unreleased]

## [1.0.0] - 2026-12-22

The first release of rung 1: a course is a folder, and here is the program that reads it.

### Added

- `tutors website`: builds the course in the current folder into `html/`, a static website of
  its own, with no server, account, database or build step.
- `tutors --version`: prints the rung's version.
- The course model (`src/course/model/`) and the generator's two halves: `authoring/` reads a
  folder of markdown into a `Course`, and `site/` renders a `Course` with Vento templates.
- Every learning-object kind but quiz, notebook and whiteboard, which the model lists and the
  site does not render.
- Two fixture courses, `minimal-course` and `demo-course`.
- `pnpm check`: type checking, the layer rules in `.dependency-cruiser.cjs`, and the tests,
  including six numbered requirements in `tests/bdd/`.
- `pnpm release:check` and `pnpm release:pack`, `CHANGELOG.md` and `LICENSE`.
