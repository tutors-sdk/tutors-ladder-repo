---
icon:
  type: mdi:tag-outline
  color: "#00979b"
---

# One workspace, one version

Five packages, one release. If the packages are never released on their own, a version number on
each of them means nothing, and a number that means nothing is a number someone will trust.

## Many packages, how many versions?

A workspace with several packages has to decide how they are versioned. There are two common
answers.

- **Independent versions.** Each package has its own version and its own releases. This suits
  packages published separately to a registry and used by different people at different speeds.
  The cost is bookkeeping: every release has to work out which packages changed and how far each
  one's number moves.
- **One version.** The workspace is released as a whole, under one number. This suits packages
  that only ever ship together. Google describes a related policy for its monorepo, the
  **one-version rule**: there is only ever one version of each dependency in the repository, so
  nobody has to ask which version they are getting.

Rung 3's packages are all `private`, depend on each other as `workspace:*`, and are never
published. They only ever ship together, as the rung. So the ladder's release design gives each
rung exactly one version, in the rung's root `package.json`, and the rung's name and number go in
the tag instead (for example `rung-03-v1.0.0`). The inner packages' `version` fields carry no
meaning, so the design sets each of them to `0.0.0` and adds a test that holds that the root is
the only version. One place to look, one number to trust.

## Semantic versioning as a promise

Semantic versioning (SemVer) gives a version three parts, `MAJOR.MINOR.PATCH`, and ties each to
the kind of change: an incompatible change to the public interface raises the major number, a
compatible addition raises the minor, and a fix that changes neither raises the patch. It only
works if the public interface is written down, because otherwise nobody can say which changes are
incompatible.

Each rung states its contract in `docs/the-release.md`, and the contract grows with the ladder.
Rung 1's contract is its commands and the layout of the site; rung 2 adds `tutors.json` and the
validator's rule codes. Rung 3 adds **each package's public surface**: removing or changing an
export is a major change, a new export is a minor one.

## The surface report decides the bump

That is where the previous note pays off. `reports/api-surface.md` already lists every export of
every package. The release idea for this rung is to compare it with the copy from the last
release. A removed or changed line means the release must be major; an added line means at least
minor. `pnpm release:check` refuses a version bump smaller than the difference, the same way rung
2's release idea compares the schema and the golden `tutors.json`. The previous release's report
is kept in the repository so that `pnpm check` and `pnpm release:check` need no network.
`pnpm release:pack` builds the artefacts that go with the release. `docs/the-release.md` describes
both for this rung.

## A repeatable install

A release is only reproducible if the tools that built it can be had again. pnpm's lockfile pins
every dependency, but not pnpm itself. The `packageManager` field in the root `package.json` names
the exact pnpm version, and Corepack, which ships with Node, can use that field to run the
matching version. The release design pins it for the same reason as the lockfile: the same inputs
should give the same install.

## Read further

- Semantic Versioning 2.0.0 (semver.org).
- Titus Winters, Tom Manshreck and Hyrum Wright (eds.), *Software Engineering at Google*
  (O'Reilly, 2020): the chapter on dependency management and the one-version rule.
- The Node.js documentation on Corepack, and the `packageManager` field.
- The pnpm documentation on workspaces and the `workspace:` protocol (pnpm.io).
