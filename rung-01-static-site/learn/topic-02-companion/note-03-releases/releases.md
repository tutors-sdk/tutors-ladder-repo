---
icon:
  type: mdi:tag-outline
  color: success
---

# Versions, changelogs and tags

This is the idea behind rung 1's release. Once other people run a program, they need to be able
to say which program they ran, find out what changed since the last one, and get back the exact
source of any release. A version, a changelog and a tag answer those three needs, and between
them they are the smallest useful release process.

## A version

A version is a name for one state of the program. Semantic Versioning gives the name three parts,
`MAJOR.MINOR.PATCH`, and a meaning for each: a change that breaks what users rely on raises the
major number, a new capability raises the minor, and a fix that changes neither raises the patch.
That turns the version into a promise about compatibility, not just a counter.

The promise only means something if it says what users rely on. For this rung that is its
commands and the layout of the site `tutors website` writes. Removing or renaming a command, or
moving a generated path, is a major change. `docs/the-release.md` states the contract.

The version should live in exactly one place. Here it is the `version` field in the rung's root
`package.json`; `tutors --version` reports it, rather than repeating it in the code where it could
drift.

## A changelog

A changelog is a file, `CHANGELOG.md`, that lists the notable changes in each version, newest
first, written for people rather than produced from commit messages. The Keep a Changelog
convention gives it a shape: a section per version with its date, changes grouped under headings
such as Added, Changed and Fixed, and an `Unreleased` section at the top where changes collect
until the next release. Releasing is then mostly renaming `Unreleased` to the new version.

## A tag

A tag is a name git attaches to one commit. A release tag ties a version to the exact source it
was built from, so anyone can check it out later. The ladder's tags take the form
`rung-01-v1.0.0`: the rung is in the name because ten rungs share one repository. A release tag
is never moved or deleted. If a release is bad, the answer is a better release with a higher
version, because people may already have the bad one and need to be able to name it.

## How they fit together

The three must agree: the version in `package.json`, a changelog section with that version, and a
tag that does not exist yet. `pnpm release:check` is the rung's check that they do, along with the
rung's own checks passing. `pnpm release:pack` produces what is attached to the release: the
built demo site, zipped, with a file of checksums so a download can be verified. The release
itself is made by a workflow, never by hand, so it is the same every time.

Later rungs build on this. Rung 2 lets the course format decide how big a version bump must be,
and rung 8 has a program write the changelog from the commits. All of them still rest on these
three things.

## Read further

- Semantic Versioning 2.0.0 (semver.org).
- Keep a Changelog (keepachangelog.com).
- Scott Chacon and Ben Straub, *Pro Git* (2nd edition), the chapter on tagging.
