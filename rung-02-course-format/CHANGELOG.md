# Changelog

Every change to this rung that a user of it would notice, newest first. The form is
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the version follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as `docs/the-release.md` defines it
for this rung.

## [Unreleased]

## [1.0.0] - 2026-12-22

The first release of rung 2: the course format becomes a contract.

### Added

- `tutors build`: writes the course in the current folder to `json/tutors.json`, for any reader.
- `tutors validate [folder] [--format text|json] [--strict]`: checks a course folder against
  eight rules with their real ids, V001 to V012, and exits non-zero on errors alone.
- `tutors website` and `tutors --version`, as on rung 1.
- `src/course/types/`: the `tutors.json` types and their JSON Schema, with the schema generated
  into `tutors-json.schema.json` by `pnpm generate:schema`.
- `src/course/rules/`: the eight rules, their folder tree and the text and JSON reports.
- A golden `tutors.json` for the minimal fixture course, and a test that fails when the
  generator's output or the schema drifts.
- Thirteen numbered requirements in `tests/bdd/`.
- `pnpm release:check`, which also refuses a version whose bump is smaller than the change to
  the contract since the last release; `pnpm release:pack`, which also publishes the schema;
  `pnpm release:record`, which writes `reports/released/` after a release; `CHANGELOG.md` and
  `LICENSE`.
