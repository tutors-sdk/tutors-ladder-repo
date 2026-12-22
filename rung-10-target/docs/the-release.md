# The release at rung 10

Rungs 1 to 7 are released by hand. On rung 8 a program writes the release pull request, and on rung 9
the release carries its evidence. Rung 10's idea is **automation with guard rails**: the same
automation, made safe to leave switched on.

A program that can tag and publish can also do so at the wrong moment, from the wrong commit, or for
the wrong person. Each guard below answers one way that could happen. Most are a setting or a few
lines, and none of them makes the release cleverer. They limit what it can do.

Rung 10 holds two releases, and they are easy to confuse. This page is about the release of the
**rung**, which starts at 1.0.0. The [last part](#two-releases-in-one-folder) sets it beside the
release of the **product**, the mono-repo's own, which is at 18.1.0.

## What a release of this rung is

Four things that agree with each other:

1. **A tag**, `rung-10-vX.Y.Z`, on a commit of `main`.
2. **A GitHub release** on that tag. Its notes are the version's section of `LADDER-CHANGELOG.md`,
   and it carries the artefacts with a `SHA256SUMS` file.
3. **A green build of that commit**: `pnpm release:check`, then `pnpm check:deep`.
4. **The evidence of that build**: what the checks measured, a bill of materials, and a provenance
   attestation for every file in `SHA256SUMS`.

Nothing is published anywhere else: no npm package, no container, no deployment.

| File | What it is for |
|---|---|
| `version.txt` | The rung's version. release-please writes it |
| `LADDER-CHANGELOG.md` | What each version of the rung holds. release-please writes it; before the first release it holds only a heading |
| `tools/ladder/` | The rung's release scripts, and the one that opens the course in `learn/` |
| `release-artefacts/` | What `pnpm release:pack` writes. Git ignores it |

A new capability of the rung is a minor version, a fix a patch, and a change that breaks what a user of
the rung relied on a major one. In practice most releases follow a regeneration from the mono-repo,
and the product's own version says how big that was.

## The guard rails

"In the workflow" means the guard is in a file under the repository's root `.github/`, and works from the
moment that file is on `main`. "Maintainer" means someone with administrator rights has to make a
setting. **Those are not active until they are made**, and nothing in the repository can show that they
were. The clicks are in the maintainer's runbook,
[docs/releasing.md](https://github.com/tutors-sdk/tutors-ladder-repo/blob/main/docs/releasing.md).

| Risk | Guard | Where it is set | Active |
|---|---|---|---|
| Releasing by accident | release-please does nothing until the repository variable `RELEASE_PLEASE` is `true`. The hand workflow for rungs 1 to 7 is a dry run unless told otherwise | `release-please.yml`, `release.yml`; the variable in the repository's settings | The switch works from the start, and starts off. **Maintainer** turns it on |
| The release pull request skips CI | release-please acts as a GitHub App with its own short-lived token. A pull request opened with the workflow's default token starts no other workflow; one opened by an App does | `release-please.yml`, the "Mint the release App token" step; the App, `RELEASE_APP_CLIENT_ID` and `RELEASE_APP_PRIVATE_KEY` | **Maintainer.** Without the App the workflow falls back to its own token and says so, and someone has to close and reopen the pull request |
| An unreviewed change reaches a release | `main` takes changes only by pull request, with `Check` green, squash-merged. The release pull request is reviewed like any other | A branch ruleset | **Maintainer** |
| A tag made or moved by hand | One tag ruleset on `rung-*` lets nobody update or delete a tag; a second lets only the release App create one. Release immutability stops a published release's files changing | Two tag rulesets, and the immutability setting | **Maintainer.** The second ruleset needs the App first |
| One person releases alone | The job that checks, packs and publishes this rung runs in the `release` environment, where an approver who did not start the run must agree | `environment: release` on the rung 10 job; the approvers in the environment's settings | **Maintainer.** GitHub creates an environment that does not exist, with no rules, so until the approvers are named the job does not wait |
| A workflow can do more than it needs | Every release workflow starts with no permissions, and each job asks for its own: `contents: write` to release, `id-token: write` only where a provenance attestation is signed | `permissions:` in each workflow; the repository's default token set to read-only | In the workflow. The repository's default is **Maintainer** |
| An action changes under a release | Every action is pinned to a commit, not to a version name that can move. zizmor checks the workflows for this and for other unsafe patterns | `uses:` lines, `zizmor.yml` | In the workflow |
| An artefact that is not what was checked | The release job builds the artefacts itself, from the tagged commit, after the checks. `SHA256SUMS` covers every file, and an attestation says which workflow built it from which commit | `tools/ladder/pack.ts`, `verify-artefacts.sh`, the attestation step | In the workflow |
| Something escapes the repository | The ladder has no npm token and no registry login to misuse. This rung's root package is `private`, and `release:check` refuses if it is not | `package.json`, `tools/ladder/check.ts` | In the rung |
| A pull request from a fork reaches a secret | Release workflows run on pushes to `main` or when a maintainer starts them, never for a pull request | `on:` in each release workflow | In the workflow |
| Commits release-please cannot read | A pull request's title must be a Conventional Commit, and squash merging makes that title the commit | `pr-title.yml`; squash merging in the settings | The check is in the workflow. Requiring it, and squash-only merging, are **Maintainer** |

Two of these are worth a second look.

**The App is the hinge.** It makes the release pull request start its own checks, and it is the one
identity the second tag ruleset can name. Until it is installed, both guards wait for it.

**The approval comes after the tag.** release-please tags the merge commit and makes a *draft* release
when the pull request merges. The approver decides whether that draft is built and published. An
approval refused leaves a tag and an unpublished draft, and the answer is the next version, never a
moved tag. The review of the release pull request is therefore the first real decision, and the
approval the second.

One guard on lower rungs is weaker here. There, a test holds that every package is private. The
mono-repo publishes `src/apps/cli/npm/tutors` to npm, so that package is not. The ladder cannot publish it,
because the mono-repo's publishing workflow does not run here and the ladder holds no token.

## Checking a release

```bash
pnpm release:check
```

runs `pnpm check`, then asks whether a release would be honest:

- `version.txt` holds a version X.Y.Z;
- `LADDER-CHANGELOG.md` has a section for it that says something, and no newer section;
- the root package is private.

It needs no network and does not look at git tags. Whether the tag is new is the workflow's question.

**On `main`, before the first release, it fails, and that is right.** release-please writes the section
in its release pull request, so until then the last line is

```text
release:check: LADDER-CHANGELOG.md has no section for 1.0.0; release-please writes it in the release pull request (docs/the-release.md)
```

The release pull request is what can be released. `main` is not.

## The deep checks

```bash
pnpm check:deep
```

mutates fourteen modules with Stryker, runs the tests against each mutant, and holds each module to its
floor in `tests/mutation/mutation-floors.json`. It needs no Docker, network or account. It is the
mono-repo's nightly "Mutation Testing" job, which took under four minutes on a GitHub runner at the commit
this rung was made from.

It gates the release and not each pull request, as on rung 9. The mono-repo's larger run, over every
library module, took eighty minutes there and is left to the mono-repo's own nights. The other deep
checks (load, Lighthouse, journeys against built images) need Docker or browsers.

## Packing a release

```bash
pnpm release:pack
```

writes `release-artefacts/`:

| Artefact | What it is |
|---|---|
| `tutors-rung-10-reader-1.0.0.tar.gz` | The course reader as static files, which any file server can host. It runs in anonymous mode: no sign-in, no database |
| `tutors-rung-10-1.0.0.manifest.json` | The rung's version, the product's version, the commit, the Node version, a hash and address for each artefact, and every file in the archive with its size and hash |
| `tutors-rung-10-evidence-1.0.0.json` | Coverage against its floors, each mutated module's score against its floor, and the packed reader's size against its budget |
| `SHA256SUMS` | A checksum for each of the three |
| `release-notes.md` | The changelog's section, for the GitHub release |

The build, the archive and the manifest are made by the mono-repo's own release code
(`tools/scripts/release/static-reader-asset.mjs` and `release-manifest.mjs`), as its
`static-reader-release.yml` makes them for a product release. `tools/ladder/pack.ts` gives the results the
rung's names and both versions. The release job adds one more file, `sbom.spdx.json`, the bill of materials.

Pack the same commit twice and the checksums are the same. That is what makes a checksum worth
publishing: anyone can build the commit again and compare. Three things make it so. The build is named after
its commit and not the time. Its settings come from `.env.example`, so a developer's own `.env` changes
nothing. And the archive records no dates or owners.

It refuses, and leaves no folder behind, when:

- the changelog has no notes for the version;
- the coverage report or the mutation report is missing (`pnpm release:pack --without-deep` packs a trial
  without the second, and the evidence says `"complete": false`);
- a measure is below its floor or over its budget;
- `tar` is not GNU tar, which the mono-repo's code needs. Run it on Linux or in WSL.

With uncommitted changes it packs a trial that says so: the commit is written as `<commit>-dirty`.

## Checking a download

```bash
gh release download rung-10-v1.0.0 --repo tutors-sdk/tutors-ladder-repo --dir rung-10-v1.0.0
cd rung-10-v1.0.0
sha256sum -c SHA256SUMS
gh attestation verify tutors-rung-10-reader-1.0.0.tar.gz --repo tutors-sdk/tutors-ladder-repo \
  --signer-workflow tutors-sdk/tutors-ladder-repo/.github/workflows/release-please.yml
```

The first check says every file is the one `SHA256SUMS` names. The second says this repository's release
workflow built it.

## How a release is made

1. Changes reach `main` as squash-merged pull requests with Conventional Commit titles.
2. release-please keeps one release pull request for this rung up to date, `chore: release rung-10 X.Y.Z`.
   It sets `version.txt` and writes the section in `LADDER-CHANGELOG.md`. The checks run on it.
3. A maintainer reviews and merges it.
4. release-please tags the merge commit and makes a draft release.
5. The release job waits for the other maintainer in the `release` environment.
6. It checks out the tag and runs `release:check`, `check:deep`, `release:pack` and the browser tests of
   the packed reader, adds the bill of materials, checks the sums, attests every file, attaches them to the draft and publishes it.

Turning everything off again is one step: set `RELEASE_PLEASE` to anything but `true`.

## Two releases in one folder

| | The rung | The product |
|---|---|---|
| Version | `1.0.0`, in `version.txt` | `18.1.0`, in the root `package.json` and the five apps' |
| Changelog | `LADDER-CHANGELOG.md` | `CHANGELOG.md` |
| Tag | `rung-10-vX.Y.Z`, in the ladder's repository | `vX.Y.Z`, in the mono-repo |
| release-please's configuration | The ladder's root `release-please-config.json`, release type `simple` | `.github/release-please/`, release type `node` |
| Scripts | `release:check`, `release:pack` | Every other `release:*` script, `promote:image`, `deploy:pin` |
| What it carries | The static reader, a manifest, evidence | Four container images, the static reader, the `tutors` program and npm package, `tutors-release.json` |
| What decides it | The checks, a review and an approval | Those, and a release candidate compared with what production runs |
| Ends with | A GitHub release | Production |

The rung's version is not in `package.json` because the mono-repo's tests hold that number to the
product's version.

The product's release has guards the rung has no use for, because it ends with students using it. A
**release candidate** is built and named before the release. The **harness** compares it with the version in
production and stops at any difference that no one claimed in `release/claims.yaml`. The candidate's image is
**promoted**, not rebuilt, so what was judged is what runs. Deploying is a reviewed change to a pinned
digest, and going back is the same change with the previous version. Read [release/SOP.md](../release/SOP.md) for how that is done today, and
[RELEASES.md](RELEASES.md) for release-please's part in it. Those files are here to be read. Their workflows run
only in the mono-repo.

## Deliberately crude

There is no rung above to fix these, so each says what would.

**Settings cannot be seen from here.** Nothing checks that the rulesets, the approvers and the App are
as the table says. A maintainer could loosen one and no build would fail. A scheduled check that reads them
through GitHub's API would close this; it needs a token that can read settings.

**The bump is not checked.** From rung 2 to rung 9, `release:check` compares the rung's contract with the last
release and refuses a version that understates the change. Here `pnpm check` compares each published package's
API with `reports/api/`, but nothing compares that with the rung's version. release-please chooses the bump
from the commit titles, and the reviewer is the check on it.

**Floors are not compared with the last release's.** Rung 9 keeps a record of the floors each release was
made with. Here a floor lowered between two releases is seen in a pull request's diff or not at all.

**The evidence believes the reports it finds.** Nothing in the coverage or mutation report names the commit
it was measured on. In the release job they were written minutes before, on the same checkout. On a laptop a
report from last week would be read just the same.

**The browser tests are a separate step.** Rungs 5 to 9 have `pnpm release:verify`. Here
`pnpm test:e2e:static-reader`, run straight after `pnpm release:pack`, opens a course in the files that were
just archived. It needs a browser, so neither `release:check` nor `release:pack` runs it.

**One app is packed.** The catalogue, Tutors Live, Tutors Time and the validator are built and checked but not
shipped with the rung. They need a server and a database to be useful, and the product's containers are the
way to run them.

**The same bytes, on one kind of machine.** Two packs on one machine match. Whether two operating systems
would agree has not been shown, and the archive also depends on the machine's `gzip`.
