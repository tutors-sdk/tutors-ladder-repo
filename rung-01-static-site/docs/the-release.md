# The release at rung 1

A change is not finished when it is merged. Someone who wants to use this rung needs to know
which version they have, what changed since the last one, and that what they downloaded is what
was built and checked. This rung's release idea is the smallest one that gives them all three:
**a version, a changelog and a tag.**

## What a release of this rung is

Three things that agree with each other:

1. **A tag**, `rung-01-vX.Y.Z`, on a commit of `main`. The rung is in the tag because ten rungs
   share one repository; the two-digit number sorts.
2. **A GitHub release** on that tag. Its notes are the version's section of `CHANGELOG.md`, and
   it carries the artefacts below with a `SHA256SUMS` file.
3. **A green build of that commit**: `pnpm release:check`, run by the workflow that makes the
   tag.

Nothing is published anywhere else. No npm package, no registry, no deployment.
`package.json` says `"private": true`, and `release:check` refuses a release that does not.

The version lives in one place, `package.json`. `tutors --version` prints it, read from that
file, so the program and the release can never disagree about which one it is.

| File | What it is for |
|---|---|
| `package.json` | The version, and nowhere else |
| `CHANGELOG.md` | What each version holds, newest first, in the [Keep a Changelog](https://keepachangelog.com) form. New entries go under `## [Unreleased]` |
| `LICENSE` | MIT, as `package.json` says |
| `tools/release/check.ts` | `pnpm release:check`: is this fit to release? |
| `tools/release/pack.ts` | `pnpm release:pack`: write what a release carries |
| `tools/release/changelog.ts` | Reads a version's section from `CHANGELOG.md` |
| `tools/release/zip.ts` | Writes a zip that is the same bytes every time |

## What the version promises

A version is a promise about what changed, so the rung has to say what it promises. At rung 1
the contract is the command line and the website it writes:

| The contract includes | A major change is | A minor change is | A patch is |
|---|---|---|---|
| The CLI's commands, and the layout of the site `tutors website` writes | A command removed or renamed; a generated path that moves | A new command or a new page | A fix that changes neither, and any change to documentation or tests alone |

Later rungs add to this table as they add things other people depend on: `tutors.json` at rung 2,
each package's exports at rung 3, the reader's URLs at rung 5.

## Checking a release

```bash
pnpm release:check
```

It runs `pnpm check`, then asks four questions of the rung as it stands, and prints one line for
each answer that is no:

- Is the version in `package.json` a release version, `X.Y.Z`?
- Does `CHANGELOG.md` have a section for exactly that version, with something in it, and is it
  the newest section?
- Is there a `LICENSE`, and is it the licence `package.json` names?
- Is the package private?

It needs no network, no Docker, no account and no git. Whether the tag `rung-01-vX.Y.Z` is still
unused is the workflow's question, because only the repository on GitHub knows the answer for
certain. The changelog is read in the Keep a Changelog
form (`## [1.0.0] - 2026-12-22`) and in the forms release-please writes
(`## [1.0.0](compare-link) (2026-12-22)`, `## 1.0.0 (2026-12-22)`), because from rung 8 a
program writes this file instead of a person.

## Packing a release

```bash
pnpm release:pack
```

```text
release-artefacts/                 git-ignored
  tutors-rung-01-site-1.0.0.zip    the demo course, built by this rung's tutors website
  release-notes.md                 the version's changelog section, for the GitHub release
  SHA256SUMS                       one line per artefact, as sha256sum writes them
```

The folder holds plain files only, and every file but `release-notes.md` and `SHA256SUMS`
itself is listed in `SHA256SUMS`. The workflow checks both before it uploads anything.

Run it twice and `SHA256SUMS` is the same both times. That is the point of it. An ordinary zip
records the time each file was written and the order the disk lists them in, so two archives of
one site differ and a checksum says nothing about what was built. `zip.ts` sorts the files, gives
every one the same date, and leaves out anything about the machine. Anyone can check out the tag,
pack it, and compare. Requirement 0066 in `tests/bdd/release.test.ts` packs twice and compares.

To check a download, put it beside `SHA256SUMS` and run `sha256sum --check --ignore-missing
SHA256SUMS`.

## How a release is made

A person does the thinking and a workflow does the tagging.

1. **The release pull request**, written by hand. It moves the entries under `## [Unreleased]`
   into a new section, `## [X.Y.Z] - YYYY-MM-DD`, and sets `version` in `package.json` to match.
   Choose X.Y.Z from the table above. Run `pnpm release:check` and `pnpm release:pack` before
   asking for a review.
2. It is reviewed and merged like any other pull request.
3. A maintainer runs the **Release a rung** workflow (`.github/workflows/release.yml`) on `main`
   and picks this rung. The workflow refuses unless it is on `main`, the tag is new and the
   changelog has the version's section; installs from the lockfile; runs `pnpm release:check` and
   `pnpm release:pack`; and stops there on a dry run, which is the default. Otherwise it waits for
   a second maintainer to approve, creates the GitHub release as a draft, uploads the artefacts,
   and publishes it. Publishing creates the tag.

The tag comes last, so a failed build leaves nothing behind. A tag is never moved or deleted: a
bad release is followed by a better one.

The workflow is the same for every rung. What it checks and packs is the rung's own two
scripts, so you can run exactly what it runs, and a later rung can ask for more without the
workflow changing.

## Deliberately crude, and which rung fixes it

**The bump is a judgement.** Nothing checks that a removed command came with a major version.
The person writing the release pull request reads the table above and decides. Rung 2 makes the
contract decide: `release:check` compares `tutors.json`'s schema and the rule codes with the last
release's and refuses a bump smaller than the difference.

**The archive is the only artefact, and nothing describes it.** There is no manifest of the
files inside it. Rung 4 builds the reader once and ships that build with a manifest of every file
and its hash.

**The changelog is written by hand.** That is right for now: writing the entries yourself is how
you learn what belongs in one. Rung 8 hands the job to release-please, which reads the commit
messages and opens the release pull request itself.

**No evidence travels with the release.** A green build is claimed, not shown. Rung 9 attaches
the evidence (coverage, mutation scores, a bill of materials and a provenance attestation) to the
release, and rung 10 adds the guard rails: protected tags, a required second person, and a switch
that turns releasing off.
