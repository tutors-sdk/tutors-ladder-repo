# Changelog

Every change to this rung that a user of it would notice, newest first. The form is
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the version follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as `docs/the-release.md` defines it
for this rung.

## [Unreleased]

## [1.0.0] - 2026-12-22

The first release of rung 7: an account, a server and a database.

### Added

- Sign-in with GitHub, the actor the server resolves for each request, and the roles that follow
  from it: a course's educators lock and unlock its topics, and students stop seeing what is
  locked.
- The reader's own server (`@sveltejs/adapter-node`): `GET /actor`, the `/api` routes that write
  a visit, a profile and a lock, and the security headers. Two migrations create the four tables
  and their row-level security. Rules 0030 to 0043.
- `GET /version`, the one route that answers the release version, the commit and the build date.
- The rung's version in the footer, in the one element marked `data-tutors-build="version"`,
  after the translated "Tutors v:", and in the line the server logs when it starts.
- `tutors website`, `tutors build`, `tutors validate` and `tutors --version`, as on rung 6.
- `pnpm release:check`, `pnpm release:pack`, `pnpm release:verify` and `pnpm release:record`, as
  on rung 6: the root carries the only version, `packageManager` pins pnpm 11.24.0, and the
  reader is built once, shipped with a manifest and tested as shipped. The reader is now a server,
  so its archive holds `build/` and a `package.json` naming what the server imports at run time,
  and `release:verify` starts it as a host would. The environment variables, the migrations and
  the server's routes join the contract `release:check` compares with the last release: a
  variable a deployment must now set, one removed or renamed, or a new migration that drops,
  renames or narrows what the previous release uses, needs a major release. A released migration
  is never edited. `release:check` also checks the environment contract against the code and
  `.env.example`.
- `CHANGELOG.md` and `LICENSE`.
