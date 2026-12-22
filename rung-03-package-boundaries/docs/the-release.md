# The release at rung 3

A change is not finished when it is merged. Someone who wants to use this rung needs to know
which version they have, what changed since the last one, and that what they downloaded is what
was built and checked. Rung 1 gave them all three: **a version, a changelog and a tag.** This
rung 2 added **the contract decides the bump**: `release:check` compares `tutors.json`'s schema,
its shape and the rule codes with the last release and refuses a number that understates the
change. This rung's idea is **one workspace, one version.** The program is now five packages,
and each one's exports are something other code relies on. They are released together, as the
rung, so they share one version, and their exports join the contract that decides it.

## What a release of this rung is

Three things that agree with each other:

1. **A tag**, `rung-03-vX.Y.Z`, on a commit of `main`. The rung is in the tag because ten rungs
   share one repository; the two-digit number sorts.
2. **A GitHub release** on that tag. Its notes are the version's section of `CHANGELOG.md`, and
   it carries the artefacts below with a `SHA256SUMS` file.
3. **A green build of that commit**: `pnpm release:check`, run by the workflow that makes the
   tag.

Nothing is published anywhere else. No npm package, no registry, no deployment.
`package.json` says `"private": true`, and `release:check` refuses a release that does not.

The version lives in one place, the root `package.json`. `tutors --version` prints it, read
from that file, so the program and the release can never disagree about which one it is.

## One workspace, one version

There are six `package.json` files now: the root's and one per package. Only the root's version
means anything. The packages are never released on their own, so each says `"version": "0.0.0"`
and `"private": true`, and `tests/architecture/packages.test.ts` fails if one does not. Rule 0068
in `tests/bdd/features/developer/release.feature` states the same requirement.

The alternative, a version per package, is what a library published to npm needs: each package
moves at its own pace and says so. Nothing here is published, and five numbers that must be
kept in step would sooner or later disagree. If a package is ever published on its own, it
earns its own version then.

Two smaller things make a release repeatable. `packageManager` in the root `package.json` pins
pnpm to the version CI installs with (`pnpm@11.24.0`), so `pnpm install --frozen-lockfile` here
is the install CI does. And `tutors --version` reads the root `package.json` from inside
`src/apps/cli`, which is the one place the code reaches outside its own package, on purpose.

| File | What it is for |
|---|---|
| `package.json` | The version, and nowhere else; every package under `src/` says `0.0.0` |
| `CHANGELOG.md` | What each version holds, newest first, in the [Keep a Changelog](https://keepachangelog.com) form. New entries go under `## [Unreleased]` |
| `LICENSE` | MIT, as `package.json` says |
| `tools/release/check.ts` | `pnpm release:check`: is this fit to release? |
| `tools/release/contract.ts` | The contract as it stands, the last release's, and the bump between them |
| `tools/release/pack.ts` | `pnpm release:pack`: write what a release carries |
| `tools/release/record.ts` | `pnpm release:record`: write `reports/released/` after a release |
| `reports/released/` | The last release's contract, committed. Absent until the first release is recorded |
| `tools/release/changelog.ts` | Reads a version's section from `CHANGELOG.md` |
| `tools/release/zip.ts` | Writes a zip that is the same bytes every time |

## What the version promises

A version is a promise about what changed, so the rung has to say what it promises. Rung 1's
contract was the command line and the website it writes; rung 2 added `tutors.json` and the rule
codes. Rung 3 adds each package's exports:

| The contract includes | A major change is | A minor change is | A patch is |
|---|---|---|---|
| The CLI's commands, and the layout of the site `tutors website` writes | A command removed or renamed; a generated path that moves | A new command or a new page | A fix that changes neither, and any change to documentation or tests alone |
| `tutors.json` and the rule codes | A field removed or retyped; a field made required; a kind or a rule code removed; a course that passed now fails | An optional field, a kind or a rule code added | A description reworded; a rule made milder |
| Each package's public surface, `reports/api-surface.md` | An export removed, or its type changed | An export added | Anything inside a package that changes no export |

The second and third rows are checked by `release:check`; the first is still a judgement. Later
rungs add to this table as they add things other people depend on: the reader's URLs at rung 5.

## The contract decides the bump

The contract at this rung is four files that are already generated, committed and gated by
`pnpm check`:

| Part | Read from | What it says |
|---|---|---|
| The schema | `src/course/types/tutors-json.schema.json` | What a `tutors.json` may hold |
| The shape | `tests/contract/golden/minimal-course.json` | What the generator actually writes: every path, and the JSON types found there |
| The rule codes | `ruleCatalogue` in `@tutors/rules` | What `tutors validate` can say, and how severely |
| The API surface | `reports/api-surface.md` | Every name each package exports, and its type |

After a release, `pnpm release:record` writes the same four, and the version, into
`reports/released/`. At the next release `release:check` compares the contract as it stands with
that record, works out the smallest bump each difference needs, and refuses a version that bumps
less, one line per difference:

```text
release:check: schema /$defs/loBase/properties/summary removed: needs a major release, but 1.0.0 → 1.0.1 is a patch
```

| Difference since the last release | Needs |
|---|---|
| A field removed or retyped, in the schema or in what the generator writes | major |
| A field made required; a value removed from an `enum` | major |
| A rule code removed; a rule that now reports an error, so a course that passed now fails | major |
| An export removed, or its line in `api-surface.md` changed | major |
| An optional field or a `$defs` entry added; a value added to an `enum`; a rule code added; an export added | minor |
| A rule made milder (error to warning) | minor |
| A description or title reworded; anything else that changes none of the above | patch |

A bigger bump than needed is allowed. A version that is not later than the recorded one is
refused. Before the first release there is no record, and `release:check` compares nothing: a
first release at 1.0.0 has nothing to be compatible with.

The comparison of two JSON documents, `jsonDifferences` in `contract.ts`, is lifted from the
mono-repo's generator differential (`tools/scripts/checks/generator-compare.ts`) and trimmed;
deciding what each difference means for a version is this rung's own.

## Checking a release

```bash
pnpm release:check
```

It runs `pnpm check`, then asks five questions of the rung as it stands, and prints one line for
each answer that is no:

- Is the version in `package.json` a release version, `X.Y.Z`?
- Does `CHANGELOG.md` have a section for exactly that version, with something in it, and is it
  the newest section?
- Is there a `LICENSE`, and is it the licence `package.json` names?
- Is the package private?
- Is the bump from the last recorded release big enough for what changed in the contract,
  the API surface included?

It needs no network, no Docker, no account and no git. Whether the tag `rung-03-vX.Y.Z` is still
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
  tutors-rung-03-site-1.0.0.zip    the demo course, built by this rung's tutors website
  tutors-json.schema.json          the contract, for a reader in another language to validate against
  release-notes.md                 the version's changelog section, for the GitHub release
  SHA256SUMS                       one line per artefact, as sha256sum writes them
```

The folder holds plain files only, and every file but `release-notes.md` and `SHA256SUMS`
itself is listed in `SHA256SUMS`. The workflow checks both before it uploads anything.

Run it twice and `SHA256SUMS` is the same both times. That is the point of it. An ordinary zip
records the time each file was written and the order the disk lists them in, so two archives of
one site differ and a checksum says nothing about what was built. `zip.ts` sorts the files, gives
every one the same date, and leaves out anything about the machine. Anyone can check out the tag,
pack it, and compare. Rule 0066 in `tests/bdd/features/developer/release.feature` packs twice and compares.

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
4. **The record.** On the new tag, a maintainer runs `pnpm release:record` and commits
   `reports/released/` in a small pull request of its own. Until that merges, the next release
   is compared with the one before. Once it has merged, `release:check` refuses the released
   version until the next release pull request moves it on. `release:pack` never writes the
   record: packing describes the release being made, recording describes the one that was.

The tag comes last, so a failed build leaves nothing behind. A tag is never moved or deleted: a
bad release is followed by a better one.

The workflow is the same for every rung. What it checks and packs is the rung's own two
scripts, so you can run exactly what it runs, and a later rung can ask for more without the
workflow changing.

## Deliberately crude, and which rung fixes it

**Only part of the contract is checked.** A removed command or a moved page still needs a person
to notice. Rung 5 adds the reader's URLs to the comparison; the command line stays a judgement.

**An export is compared as one line of text.** `api-surface.md` shortens a long signature to 110
characters, so a change past that point is not seen, and any change to a line counts as major,
even one that only widens what a function accepts. The mono-repo keeps a fuller report per
package, gated by `pnpm api-report:check`; the ladder keeps the short one, because a report nobody
reads gates nothing.

**The shape is one course deep.** What the generator writes is read from one golden file, the
minimal fixture. A field only some other course would carry is not seen. The mono-repo runs its
generator differential over a corpus of real courses; the ladder does not.

**The record is committed by hand.** A maintainer has to remember `pnpm release:record` after
each release. From rung 8 a job already runs on every release tag, which is the natural place to
record it; until a rung does, it is a step in the maintainer's list.

**Nothing describes what is inside the archive.** There is no manifest of the
files inside it. Rung 4 builds the reader once and ships that build with a manifest of every file
and its hash.

**The changelog is written by hand.** That is right for now: writing the entries yourself is how
you learn what belongs in one. Rung 8 hands the job to release-please, which reads the commit
messages and opens the release pull request itself.

**No evidence travels with the release.** A green build is claimed, not shown. Rung 9 attaches
the evidence (coverage, mutation scores, a bill of materials and a provenance attestation) to the
release, and rung 10 adds the guard rails: protected tags, a required second person, and a switch
that turns releasing off.
