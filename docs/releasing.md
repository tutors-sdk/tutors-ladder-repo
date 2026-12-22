# Releasing a rung

The maintainer's runbook. The reasoning is in
[`design/release-readiness.md`](./design/release-readiness.md); this page is what to click and run.

A release of rung *N* is three things that agree with each other: a tag `rung-NN-vX.Y.Z` on a
commit of `main`; a GitHub release on that tag, with the rung's changelog section as its notes and
the rung's artefacts with a `SHA256SUMS` file; and a green build of that commit, run by the
workflow that made the tag. A tag is made by a workflow, never by hand, and is never moved or
deleted. A bad release is followed by a better one.

| Rungs | How | Workflow |
|---|---|---|
| 1 to 7 | A person writes the release pull request; a workflow checks, packs and tags | [`release.yml`](../.github/workflows/release.yml), **Release a rung** |
| 8 to 10 | release-please writes the release pull request; merging it tags and releases | [`release-please.yml`](../.github/workflows/release-please.yml), with [`release-please-config.json`](../release-please-config.json) and [`.release-please-manifest.json`](../.release-please-manifest.json) |

Two more workflows support both: [`pr-title.yml`](../.github/workflows/pr-title.yml) holds every
pull request title to a Conventional Commit, because squash merging makes the title the commit that
release-please reads; [`zizmor.yml`](../.github/workflows/zizmor.yml) checks the workflows
themselves.

## One-time settings

None of these can be made from a pull request. They are listed in the order to make them. Each
names the place in the repository's **Settings** tab and the exact value.

### 1. Squash merging only

**Settings → General → Pull Requests**

- Untick **Allow merge commits**.
- Tick **Allow squash merging**, and set its default commit message to **Pull request title**.
- Untick **Allow rebase merging**.
- Tick **Automatically delete head branches** (release-please makes a fresh branch for each
  release pull request).

With squash merging the pull request title becomes the one commit on `main`. The **PR Title**
check makes sure release-please can read it.

### 2. Protect `main`

**Settings → Rules → Rulesets → New ruleset → New branch ruleset**

| Field | Value |
|---|---|
| Ruleset name | `main` |
| Enforcement status | **Active** |
| Bypass list | empty |
| Target branches | **Add target → Include default branch** |
| Restrict deletions | ticked |
| Require a pull request before merging | ticked; **Allowed merge methods**: Squash only |
| Require status checks to pass | ticked; add the checks below |
| Block force pushes | ticked |

The required status checks, by the names the checks show on a pull request:

- From **Check**: `rung-01-static-site`, `rung-02-course-format`, `rung-03-package-boundaries`,
  `rung-04-reader-shell`, `rung-05-routes`, `rung-06-reader-features`, `rung-07-auth-and-data`,
  `rung-08-live`, `rung-09-testing-the-tests`, and `rung-10-target` once rung 10 joins the matrix.
- From **PR Title**: `The title is a Conventional Commit`.

A check appears in the picker only after it has run once in the repository, so open one pull
request after the workflows are merged and add the checks then.

### 3. The workflow token

**Settings → Actions → General → Workflow permissions**

- Choose **Read repository contents and packages permissions**. Each workflow asks for more, job
  by job, only where it needs it.
- **Allow GitHub Actions to create and approve pull requests**: this one box controls both
  creating and approving. release-please with the workflow token (rung 8's simple form) needs to
  *create* pull requests, so:
  - while there is no release App, leave it **ticked**;
  - once the release App is installed (step 7), **untick** it. From then on no workflow token can
    open or approve a pull request.

### 4. Tags: two tag rulesets

Two rulesets, because a ruleset's bypass list lifts every rule in it at once. The first has no
bypass at all; the second lets only the release identity create a tag.

**Settings → Rules → Rulesets → New ruleset → New tag ruleset**, twice:

| Field | `rung tags are permanent` | `only the release identity creates rung tags` |
|---|---|---|
| Enforcement status | **Active** | **Active**, once the release App exists (step 7) |
| Bypass list | empty | the release App only |
| Target tags | **Include by pattern** `rung-*` | **Include by pattern** `rung-*` |
| Restrict creations | – | ticked |
| Restrict updates | ticked | – |
| Restrict deletions | ticked | – |
| Block force pushes | ticked | – |

Create the second ruleset with enforcement **Disabled** until the App is installed. Whether the
workflow token itself can be put on a bypass list is not settled (GitHub's documentation lists
GitHub Apps, roles and teams, and does not mention the Actions token), so until then the workflow
token makes the tags and only the first ruleset applies.

### 5. Release immutability

**Settings → General → Releases → Enable release immutability**

A published release's assets and its tag can no longer change. It applies to releases published
after it is turned on, so turn it on before the first release. Both workflows attach the
artefacts to a *draft* release and publish it last, which is what immutability needs.

### 6. The `release` environment

**Create it before the first real release and before setting `RELEASE_PLEASE`.** GitHub makes a missing
environment by itself, with no rules, and a release would then wait for nobody.

**Settings → Environments → New environment**, named `release`:

| Field | Value |
|---|---|
| Required reviewers | both maintainers |
| Prevent self-review | ticked: the person who started the run cannot approve it |
| Wait timer | off |
| Allow administrators to bypass configured protection rules | unticked |
| Deployment branches and tags | **Selected branches and tags**; add the branch rule `main` |

The publishing job of **Release a rung** and rung 10's release job wait here for the other
maintainer.

### 7. The release App

Rung 10's guard rail. Until it exists every release workflow falls back to the workflow token and
says so in a notice on the run.

1. **Organisation settings → Developer settings → GitHub Apps → New GitHub App.** Name it, for
   example, `tutors-ladder-release`. Homepage URL: the repository. **Webhook**: untick *Active*.
2. **Repository permissions**: *Contents* read and write; *Pull requests* read and write;
   *Issues* read and write (release-please labels its pull requests); *Metadata* read (required).
   Nothing else.
3. **Where can this GitHub App be installed?** *Only on this account*. Create it.
4. Note the **Client ID** on the App's page. **Generate a private key** and keep the `.pem` file
   only long enough to paste it in step 6.
5. **Install App → Only select repositories →** this repository.
6. In this repository, **Settings → Secrets and variables → Actions**:
   - **Variables** tab → **New repository variable**: `RELEASE_APP_CLIENT_ID` = the Client ID.
   - **Secrets** tab → **New repository secret**: `RELEASE_APP_PRIVATE_KEY` = the whole contents
     of the `.pem` file. Delete the file afterwards.
7. Add the App to the bypass list of `only the release identity creates rung tags` and set that
   ruleset to **Active**. Untick **Allow GitHub Actions to create and approve pull requests**
   (step 3).

The key is a repository secret rather than an environment secret because release-please runs on
every push to `main` and must not wait for an approver. zizmor's `auditor` persona reports this
(`secrets-outside-env`); the token it mints is short-lived and limited to the three permissions
above.

### 8. Turn release-please on

**Settings → Secrets and variables → Actions → Variables → New repository variable**:
`RELEASE_PLEASE` = `true`. Until then `release-please.yml` does nothing. Setting it to anything
else turns it off again.

## Prove the hand workflow on a fork first

`release.yml` cannot be tested without making a real release, and one step rests on a GitHub
behaviour this repository has not yet seen: **publishing a draft release creates its tag at the
draft's target commit.** The publishing script checks this afterwards and fails loudly if the tag
names any other commit, but a tag made in the wrong place cannot be taken back here, so prove it
on a fork first:

1. Fork the repository to a personal account. In the fork, enable Actions, create a `release`
   environment (you may approve your own run there; untick *Prevent self-review*), and turn on
   release immutability.
2. Run **Release a rung** for `rung-01-static-site` with *dry-run* ticked. Check the job summary:
   the version, the tag, the commit and the artefacts with their hashes.
3. Start a real run (*dry-run* unticked). While its *publish* job waits for approval, push one
   more commit to the fork's `main`, so `main` has moved on from the commit the run checked. Then
   approve the run.
4. Check that the tag `rung-01-v1.0.0` names the commit the run checked (the run's *Commit* line),
   not the newer head of `main`: `git ls-remote --tags origin rung-01-v1.0.0`, then
   `git rev-parse <that>^{commit}`.
5. Check the release: published, not a draft, its notes are the changelog section, and every
   artefact is attached. Download them and run `sha256sum -c SHA256SUMS`.
6. Run the workflow again for the same rung. It must refuse, because the tag exists.

Do the same for release-please on the fork if you want to see a release pull request before this
repository does: set `RELEASE_PLEASE` there, merge a `docs(rung-08): …` change, and watch the pull
request it opens.

## Releasing rungs 1 to 7

A person does the thinking and a workflow does the tagging.

1. **The release pull request.** On a branch, in the rung's folder:
   - move the entries under `## Unreleased` in `CHANGELOG.md` into a new section for the version;
   - set `version` in the rung's root `package.json` to the same version;
   - run `pnpm release:check` locally. It refuses a bump smaller than the change (from rung 2 it
     compares the contract with the last release in `reports/released/`).

   Title it `chore(rung-03): release 1.1.0` (the rung's own number and the version). Review and
   merge it like any other.
2. **A dry run.** **Actions → Release a rung → Run workflow**, from `main`. Pick the rung, leave
   **dry-run** ticked. It refuses unless it runs on `main`, the tag is new and the checks pass;
   the job summary shows the rung, version, tag, commit, and each artefact with its size and
   SHA-256. The artefacts are kept on the run for seven days.
3. **The real run.** Run it again with **dry-run** unticked. The *check* job does everything the
   dry run did, again, on the current `main`. The *publish* job then waits: the other maintainer
   opens the run, **Review deployments → release → Approve and deploy**. It creates a draft
   release on the checked commit, attaches the artefacts the check job built (nothing is
   rebuilt), publishes the release, which creates the tag, and checks that the tag names the
   checked commit.
4. **Record the release** (rungs 2 to 7). The next `release:check` compares the contract with
   the last release's, kept in `reports/released/`: the schema, the API surface, the route list,
   and so on. Check out the tag, run `pnpm install --frozen-lockfile && pnpm release:record` in
   the rung, and commit the `reports/released/` it writes in a pull request titled
   `chore(rung-03): record release 1.1.0`.

## Releasing rungs 8 to 10

From rung 8 the release pull request is written by a program.

1. Changes reach `main` as squash-merged pull requests with Conventional Commit titles. A
   `feat`, `fix`, `perf`, `revert`, `docs`, `test`, `refactor` or `build` change that touches
   `rung-08-live/` counts towards rung 8's next release; `chore` and `ci` changes are left out
   of the changelog and start no release. A commit that touches two rungs counts for both.
2. On each push to `main`, release-please keeps one release pull request per rung that has
   something to release, titled `chore: release rung-08 1.1.0`. It sets the version in the rung's
   `package.json`, writes the section in the rung's `CHANGELOG.md`, and records the version in
   `.release-please-manifest.json`. Do not push to its branch; it is rewritten on every push.
3. **Rung 8's deliberately crude point.** Without the release App, release-please opens that
   pull request with the workflow token, and GitHub starts no workflow for a pull request a
   workflow token opened. **Check and PR Title do not run on it by themselves**, and the
   protection on `main` then waits for checks that never start. To start them, **close the pull
   request and reopen it** (a person's action, which starts the workflows). Rung 10 fixes this:
   with the release App, release-please opens the pull request as the App, and the checks start
   on their own.
4. Review and merge the release pull request. The push to `main` runs release-please again: it
   tags the merge commit `rung-08-v1.1.0` and makes a *draft* release with the changelog
   section as its notes. Note the order differs from rungs 1 to 7: here the tag exists before the
   artefacts are built.
5. The rung's own job checks out the tag and:
   - **rung 8**: runs `release:check`, `release:pack` and `release:verify`, verifies `SHA256SUMS`,
     attaches the artefacts and publishes the release;
   - **rung 9**: also runs `pnpm check:deep`, attaches the evidence bundle the rung packs and a
     software bill of materials (`sbom.spdx.json`, SPDX, made by Syft), and records a build
     provenance attestation for every file in `SHA256SUMS`;
   - **rung 10**: as rung 9, and waits for the other maintainer in the `release` environment
     before anything is built or attached.
6. Rungs 8 and 9: record the release as in step 4 of rungs 1 to 7. Use a
   `chore(rung-08): …` title so it does not start a release of its own.

## The first 1.0.0 of every rung

Everything is built first and `1.0.0` is tagged once, at the end. Before you start:

- every pull request in the design is merged (the release thread, the courses, rung 10 and these
  workflows), and `Check` is green on `main` for all ten rungs;
- settings 1 to 6 are made, and the fork proof above has passed;
- the root `package.json` of rungs 1 to 9 says `1.0.0`, and so does `rung-10-target/version.txt`.

### Rungs 1 to 7, in order

For each rung from 1 to 7:

1. If its `CHANGELOG.md` still holds the entries under `## Unreleased`, they move under
   `## 1.0.0` in a release pull request first. One pull request may prepare all seven
   (`chore: release rungs 1 to 7 at 1.0.0`).
2. A dry run, then a real run, of **Release a rung**.
3. From rung 2, the record pull request.

Go in order, 1 to 7, so each rung's first release is in place before the next.

### Rungs 8 to 10

**How release-please knows the first version is `1.0.0`.** The manifest starts empty (`{}`) and
the configuration sets `"initial-version": "1.0.0"`. This is the documented way for a rung that
has never been released:

- `initial-version` is described in release-please's
  [configuration schema](https://github.com/googleapis/release-please/blob/main/schemas/config.json)
  as "Releases the initial library with a specified version". release-please uses it only when it
  finds no previous release of the package (`initialReleaseVersion()` in `src/strategies/base.ts`).
  Once `rung-08-v1.0.0` exists it is never consulted again, so **nothing has to be removed
  afterwards**.
- Writing `"rung-08-live": "1.0.0"` in the manifest instead would be wrong here.
  [`docs/manifest-releaser.md`](https://github.com/googleapis/release-please/blob/main/docs/manifest-releaser.md#initial-version)
  says a manifest entry is "the last-released/current version", so release-please would propose
  `1.0.1` or `1.1.0` as the first release.
- `release-as: "1.0.0"` would also give `1.0.0`, but the schema marks it deprecated, and the same
  document says it must be removed or raised after the release pull request is merged, or every
  later release is proposed at that version too.
- `bootstrap-sha` only limits how far back the first changelog reads; it does not set a version.
  It is not set, so the first changelog section lists every user-facing Conventional Commit that
  ever touched the rung's folder (up to release-please's 500-commit search depth). Older commits
  on `main` are not Conventional Commits and are left out.

Do not edit the manifest by hand after this; release-please records each release in it.

Then:

1. Each of `rung-08-live/`, `rung-09-testing-the-tests/` and `rung-10-target/` has a
   changelog (rung 10's is `LADDER-CHANGELOG.md`) with a `# Changelog` heading and no version
   sections yet; release-please writes the `1.0.0` section.
2. Set `RELEASE_PLEASE` to `true` (setting 8). The next push to `main` opens up to three release
   pull requests, `chore: release rung-08 1.0.0`, `… rung-09 1.0.0` and `… rung-10 1.0.0`.
   release-please opens one only for a rung with at least one user-facing Conventional Commit in
   its folder. If one is missing, merge a small `docs(rung-09): …` change to that rung.
3. Without the App, close and reopen each release pull request so `Check` runs on it.
4. Merge rung 8's, then rung 9's, then rung 10's, each after the previous rung's release job has
   published. Approve rung 10's release job in the `release` environment.
5. Install the release App (setting 7) once rung 8's first release has shown the crude form
   working, so later release pull requests start their checks by themselves.

## When a release goes wrong

**Never move or delete a tag, and never replace a published release's assets.** The tag rulesets
and release immutability enforce this; do not look for a way round them. A bad release is followed
by a better one.

| What happened | What to do |
|---|---|
| **Release a rung** failed in the *check* job | Nothing was created. Fix the cause on `main` through a pull request and run it again |
| It failed in the *publish* job, before publishing | There may be a draft release with no tag. Open **Releases**, delete that draft (a draft has no tag, so nothing permanent is lost), and run the workflow again. The workflow refuses while the draft is there, rather than guess |
| The approver rejected the run | Nothing was created. Run it again when ready |
| A rung 8–10 release job failed on something passing (the network, a runner) | **Re-run failed jobs** on the run. Attaching is safe to repeat while the release is a draft |
| A rung 8–10 release job failed because the tagged commit fails its checks | The tag exists and the release is a draft. Leave the draft unpublished and edit its notes to say it was not released (keep it: release-please finds the previous release through it). Merge a `fix(rung-08): …` change; release-please proposes the next patch version |
| A published release is wrong | Edit its notes to say what is wrong and which release replaces it; then release a fix: a new release pull request (rungs 1–7) or a `fix(…)` change (rungs 8–10) |
| The publishing script reports that the tag names a different commit | Stop. Do not move the tag. Mark the release as not to be used in its notes, find out why on the fork, and release a new version |

## Verifying an artefact

Anyone can check what they downloaded, without an account on the project.

```sh
gh release download rung-03-v1.0.0 --repo tutors-sdk/tutors-ladder-repo --dir rung-03-v1.0.0
cd rung-03-v1.0.0
sha256sum -c SHA256SUMS
```

From rung 9 every file listed in `SHA256SUMS` also has a build provenance attestation, which says
which workflow, on which commit of this repository, built it:

```sh
gh attestation verify sbom.spdx.json --repo tutors-sdk/tutors-ladder-repo \
  --signer-workflow tutors-sdk/tutors-ladder-repo/.github/workflows/release-please.yml
```

With release immutability on, GitHub also attests each published release itself:
`gh release verify rung-03-v1.0.0 --repo tutors-sdk/tutors-ladder-repo` and
`gh release verify-asset rung-03-v1.0.0 SHA256SUMS --repo tutors-sdk/tutors-ladder-repo`.

## What the workflows rely on from each rung

The workflows are the same for every rung; each rung supplies the rest.

- `pnpm release:check`: the rung's `pnpm check` and its release checks, offline.
- `pnpm release:pack`: writes `release-artefacts/` with the artefacts, `SHA256SUMS` listing every
  artefact, and `release-notes.md` (the changelog section for the version). Only plain files,
  named with letters, digits, `.`, `_` and `-`.
- The workflows run `release:pack` with `GIT_SHA` set to the commit and `SOURCE_DATE_EPOCH` to its
  time, so `/version` (from rung 7) names the commit. Without them it answers `unknown`.
- `pnpm release:verify`, from rung 5: the browser tests, run against the packed archive.
- The version is the `version` of the rung's root `package.json`, and the changelog is
  `CHANGELOG.md` at the rung's root. **Rung 10 differs**: its `package.json` and `CHANGELOG.md`
  are the mono-repo's own (18.x), so its version as a rung is in `version.txt` and its changelog
  is `LADDER-CHANGELOG.md`. That is why its `release-type` is `simple`.
- Rung 10 has no `release:verify`. Its job runs `pnpm test:e2e:static-reader` after packing, on
  the build the archive was made from.
- `release:check` never looks at git tags. The workflow for rungs 1 to 7 refuses a tag that exists;
  rungs 8 to 10 run it on the tag release-please has just made.
- Rungs 9 and 10 run `pnpm check:deep` before `pnpm release:pack`, and the
  evidence bundle is one or more files in `release-artefacts/`, listed in `SHA256SUMS`.
