# Design: every rung can be released

**Status:** proposed 2026-12-22, not approved. Nothing here is built. Shared rules:
[README.md](./README.md). Decisions needed are in [Decisions](#decisions).

**Question answered:** how does a change leave this repository as something with a version, a
record of what changed, and proof that it was built and checked?

The ladder already holds that *every rung brings its own assurance*. This design adds a second
standing principle: **every rung can be released.** Releasing is not a rung. Each rung earns one
release idea that fits its theme, a rung is released by hand until rung 10, and rung 10 hands the
same steps to release-please.

## Where the ladder is today

Measured on `main` at `ba001f0`.

| | |
|---|---|
| Versions | Each rung's root `package.json` carries its rung number: `1.0.0`, `2.0.0` … `10.0.0` |
| Inner packages (rungs 3–9) | Each carries the number of the rung it last changed in: rung 7 has packages at `3.0.0`, `4.0.0`, `5.0.0`, `6.0.0` and `7.0.0` |
| Tags and GitHub releases | None |
| `CHANGELOG.md`, `LICENSE` | None in rungs 1–9, though each `package.json` says MIT |
| `tutors --version` | Not there; the CLI knows `website`, `build`, `validate` and `help` |
| CI | `check.yml` runs `pnpm check` for rungs 1–9 on pull requests and on `main` |
| Rung 10 | Left out of CI. Its README says tests, app type checks and the layer check all fail, and that it will be regenerated from the restructured mono-repo |
| Repository settings | `main` is unprotected; merge commits, squash and rebase are all allowed; workflows default to a read-write token and may approve pull requests; no secrets, variables or rulesets |

Two things follow. Rungs 1–9 can be tagged on a green build as soon as there is a way to tag
them. Rung 10 cannot honestly carry a version until it passes its own checks.

## What a release of a rung is

A release of rung *N* is three things that agree with each other:

1. **A tag** `rung-NN-vX.Y.Z` on a commit of `main`, for example `rung-03-v1.0.0`. The rung is
   in the tag because ten rungs share one repository; the two-digit form sorts.
2. **A GitHub release** on that tag: the rung's changelog section as its notes, and the rung's
   artefacts with a `SHA256SUMS` file.
3. **A green build of that commit**: the rung's `pnpm check`, and whatever else the rung has
   earned by then, run by the workflow that makes the tag.

Nothing is published anywhere else. No npm package, no container registry, no deployment: every
package stays `private`, and a test says so.

A tag is made by a workflow, never by hand, and is never moved or deleted. A bad release is
followed by a better one.

### One version per rung, starting at 1.0.0

The version lives in one place: the rung's root `package.json`. All ten become `1.0.0`. The rung
number stays in the package name (`tutors-rung-3`) and the tag.

Inner packages are private and are never released on their own, so their `version` carries no
meaning. The proposal is to set every one to `0.0.0` in rungs 3–9 and to add a test that the root
is the only version. Two consequences:

- `@tutors/app-config`'s Vite config sets `APP_VERSION` from the app's own `package.json` (rung 7
  on). It would read the rung root instead, so a running reader logs the version it was released
  as.
- Rung 9's `src/` must equal rung 8's, byte for byte (`check:src`). A version that lived inside
  `src/` would break that check at rung 9's first release of its own. Keeping the version out of
  `src/` is what lets rungs 8 and 9 be versioned separately.

Rung 10 is different: it is the mono-repo, whose reader is at 18 and whose CLI is at 5. Those
product versions stay as they are. `1.0.0` is the version of the rung as a rung.

### What semver means for a rung

Each rung states its contract in `docs/the-release.md`, and the contract grows as the rung does:

| From rung | The contract includes | A major change is |
|---|---|---|
| 1 | CLI commands, and the layout of the site `tutors website` writes | A command removed or renamed; a generated path that moves |
| 2 | `tutors.json` and the rule codes | A field removed or retyped; a course that passed now fails |
| 3 | Each package's public surface | An export removed or changed |
| 5 | The reader's URLs | A route removed or reshaped |
| 6 | Stored preference keys and message keys | A stored preference that no longer loads |
| 7 | Environment variables, the database schema, the server's routes | A new required variable; a migration the previous release cannot run on |
| 8 | Realtime message shapes | A message the previous reader or Live cannot read |

A new capability is minor. A fix that changes none of the above is patch. Documentation and tests
alone are patch.

## One release idea per rung

Each idea is carried up into every later rung, as code is today. Where the mono-repo already has
the code, it is lifted and trimmed (rule 2 of the shared rules); the last column names the source
in `rung-10-target/`.

| Rung | The idea | What the rung gains | Lifted from |
|---|---|---|---|
| **1** | **A version, a changelog and a tag.** | `tutors --version`; `CHANGELOG.md` with an `Unreleased` section; `LICENSE`; `pnpm release:check` (the checks pass, the changelog has a section for the version, the tag does not exist yet); `pnpm release:pack` (the demo site, zipped, with checksums); `docs/the-release.md` | The CHANGELOG's shape |
| **2** | **The contract decides the bump.** | `release:check` compares `tutors.schema.json` and the golden `tutors.json` with the last release's and refuses a bump smaller than the difference. The schema is a release artefact | `generate-tutors-json-schema.ts`, `generator-diff.ts` |
| **3** | **One workspace, one version.** | The test that only the root has a version; `reports/api-surface.md` compared with the last release's, feeding the same bump check; `packageManager` pinned so an install is repeatable | `api-surface.ts` |
| **4** | **Build once, ship that.** | The built reader as an archive with a manifest of every file and its hash; the version shown in one marked place in the page | `release/static-reader-asset.mjs`, `release/release-manifest.mjs` |
| **5** | **Test what you ship.** | The browser tests run against the built archive, served as a visitor would get it, and not against the dev server. The route list is compared with the last release's | `static-reader-release.yml` |
| **6** | **Stored state outlives a release.** | Preferences written by the last release still load in this one; every language has every message; the accessibility checks gate the release | The harness's `persistence` and `upgrade` artefacts |
| **7** | **Configuration, migrations and going back.** | The environment contract is checked at release; a migration must leave the previous release working, so going back is possible; `/version` answers the release, the commit and the build date, and nothing else does; the built server is the artefact | `env-contract.ts`, `migrations.ts`, `build-identity.ts`, `server-smoke.ts` |
| **8** | **Two applications, one release.** | The reader and Live are built from one tag and listed in one manifest; a contract test holds the Realtime message shapes; the changelog is grouped by application | `release-manifest.mjs`, `release-changelog.ts` |
| **9** | **A release is a claim with evidence.** | A release candidate (`-rc.N`) before the release; `check:deep` gates the release but not the pull request; ratchets compare with the last release; the evidence (coverage, mutation scores, bundle sizes), a software bill of materials and a build provenance attestation are attached | `release-candidate.ts`, `release-quality.ts` |
| **10** | **Automation with guard rails.** | release-please writes the release pull request from the commit history; merging it tags and releases. Everything rungs 1–9 did by hand is now a reviewed pull request | The mono-repo's own release-please work, when it lands |

Rung 9's design says "container and release checks stay at rung 10, which has something to
deploy". Containers and deployment still do. Release checks no longer wait: a version, a
changelog and a checked artefact need nothing to deploy to.

Each rung's `README.md` gains a short "Release it" section and one exercise. Each release rule is
an EARS Rule in `tests/bdd/features/developer/release.feature`, numbered on from the ladder's last
Rule.

`pnpm check` keeps its promise: no Docker, no account, no network. `release:check` may need the
previous release, so it reads a small `reports/released/` folder that the release itself commits
back (schema, API surface, route list), and not the network.

## How rungs 1 to 9 are released: by hand, through one workflow

A person does the thinking and a workflow does the tagging.

1. A pull request moves the rung's `Unreleased` changelog entries under a new version and bumps
   the root `package.json`. This is the release pull request, written by hand.
2. It is reviewed and merged like any other.
3. A maintainer runs **Release a rung** (`release.yml`, `workflow_dispatch`) and picks the rung.

The workflow, in order:

1. Refuses unless it runs on `main`, the tag is new, and the changelog has that version's section.
2. Installs from the lockfile and runs the rung's `pnpm release:check`.
3. Runs `pnpm release:pack` and writes `SHA256SUMS`.
4. Stops here on a dry run, which is the default, and prints what it would tag.
5. Waits for approval from the `release` environment.
6. Creates the release as a draft, uploads the artefacts, then publishes it, which creates the tag.

The tag comes last, so a failed build leaves nothing behind. The workflow is the same for every
rung; what it checks and packs is the rung's own two scripts, so a learner can run both locally
and a later rung can ask for more without the workflow changing.

## How rung 10 is released: release-please

At rung 10 the release pull request is written by a program. release-please reads the
Conventional Commits that touched `rung-10-target/`, works out the bump, writes the changelog
section and the version, and opens a pull request. Merging it creates `rung-10-v1.0.0` and its
GitHub release. A second job then builds, checks and attaches the artefacts.

The learner has made nine releases by hand by this point, so each thing release-please does is a
step they recognise.

Configuration, at the repository root because GitHub only runs workflows from there:

```json
{
  "include-component-in-tag": true,
  "packages": {
    "rung-10-target": { "release-type": "node", "component": "rung-10" }
  }
}
```

The tag format is the same one the hand workflow uses. Adding rungs 1–9 to this file later would
move them to release-please without renaming a tag.

### The guard rails

"With safety in mind" means these, each a setting or a few lines, each explained in rung 10's
`docs/the-release.md`:

| Risk | Guard |
|---|---|
| A tag made or moved by hand | A tag ruleset on `rung-*`: only the release identity may create one, nobody may update or delete one. Release immutability turned on |
| An unreviewed change reaches a release | `main` protected: pull request required, `Check` required, squash only. The release pull request is reviewed like any other |
| The release pull request skips CI | Pull requests opened with the default workflow token do not start workflows, so release-please runs as a GitHub App with its own short-lived token |
| A workflow can do more than it needs | The default token becomes read-only and may not approve pull requests. Only the release job asks for `contents: write`, and only the attestation step for `id-token: write` |
| A changed action runs with release rights | Every action pinned by commit, as `check.yml` already does; zizmor checks the workflows |
| One person releases alone | The `release` environment needs an approver, and the approver cannot be the person who started the run |
| Releasing by accident | A repository variable turns release-please on, so it is off until someone decides; the hand workflow defaults to a dry run |
| An artefact that is not what was checked | Built by the release job from the tagged commit, with checksums and a provenance attestation a reader can verify with `gh attestation verify` |
| Something escapes the repository | No registry and no npm token exist to misuse. A test holds every package `private` |
| A pull request from a fork reaches a secret | Release workflows run on `workflow_dispatch` and on `main` only, never on `pull_request_target` |
| Commits that release-please cannot read | Pull request titles are checked as Conventional Commits; squash merging makes the title the commit |

## Rung 10 must pass first

A `1.0.0` on a tree that fails its own checks would contradict everything the nine rungs below it
teach. Rung 10 is released after:

1. it is regenerated from the restructured mono-repo (**L10** in the shared plan, still open);
2. its `pnpm check` passes and it joins the `Check` matrix.

The mono-repo's own release-please pull request is still a draft. If it merges before L10, rung 10
arrives with the mono-repo's configuration inside it, and `the-release.md` can point at both: the
product's releases inside the rung, and the rung's release at the root.

## The pull requests

Small, in order. Each stage ends somewhere worth stopping.

**Stage A: rungs 1–9 tagged at 1.0.0.**

| PR | Contents |
|---|---|
| **R-A1** | Every root version to `1.0.0`; inner versions to `0.0.0` with the test; `APP_VERSION` from the rung root; rung 9's manifest re-pinned to the new rung 8 |
| **R-A2** | `CHANGELOG.md` and `LICENSE` in rungs 1–9; `release:check` and `release:pack` in their rung-1 form, carried up |
| **R-A3** | `release.yml`; `check.yml` unchanged apart from a pull request title check; workflows checked by zizmor |
| — | Maintainer: the settings in [Maintainer steps](#maintainer-steps) |
| — | Maintainer: nine dry runs, then nine releases, `rung-01-v1.0.0` to `rung-09-v1.0.0` |

**Stage B: one idea per rung.** Nine pull requests, **R-B1** to **R-B9**, one per row of the
table above. Each adds its idea to its rung and carries it up, so R-B1 touches nine rungs and R-B9
touches one. Each ends in a minor release of the rungs it touched, so the ladder's own history
shows `1.1.0`, `1.2.0` and what earned them. R-B1 also adds the principle to `the-ladder.md` and
the root README.

**Stage C: rung 10.**

| PR | Contents |
|---|---|
| **L10** | Regenerate `rung-10-target/` (already planned) |
| **R-C1** | Rung 10 passes `pnpm check` and joins the `Check` matrix |
| **R-C2** | release-please configuration, manifest and workflow; rung 10's `docs/the-release.md` with the guard rails |
| — | Maintainer: install the App, set the variable, merge the first release pull request: `rung-10-v1.0.0` |

Stage A is the smallest and gives nine tagged, green releases. Stage B is the bulk:
nine ideas, each repeated up the ladder. Stage C waits on L10.

## Maintainer steps

None of these can be done from a pull request.

1. Allow squash merging only.
2. Protect `main`: pull request required, the nine `Check` jobs required.
3. Set the default workflow token to read-only and stop workflows approving pull requests.
4. Add the tag ruleset for `rung-*` and turn on release immutability.
5. Create the `release` environment with its approvers.
6. Stage C only: install the release App on this repository, add its id and key as secrets, and
   set the variable that turns release-please on.

## Risks

- **Carrying ideas up is repetitive.** R-B1 is the same change nine times. This is how the ladder
  already works, and a pull request that repeats one diff is quick to review, but it is the main
  cost of this design.
- **Rung 9's manifest.** Any stage B change inside `src/` at rung 8 or below needs rung 9's `src/`
  and manifest brought along. R-A1 does it once; the release scripts live in `tools/`, outside
  `src/`, to keep it rare.
- **Two release mechanisms.** A hand workflow for nine rungs and release-please for one is more to
  maintain than either alone. It is the price of teaching the steps before automating them.
- **Scope.** The root README says the ladder considers QA, deployment and operations only lightly.
  This widens it. The ladder's author should agree before stage B.
- **Draft releases and tags.** Step 6 of the hand workflow relies on a draft release creating its
  tag only when published. R-A3 proves that on a fork before it is used here.

## Decisions

1. **Two mechanisms or one.** By hand through a workflow for rungs 1–9 and release-please for
   rung 10 (recommended, it is the culmination asked for), or release-please for all ten from the
   start, with the hand steps only described.
2. **Tag form.** `rung-03-v1.0.0` (recommended), or another.
3. **Inner package versions.** `0.0.0` everywhere with one version at the root (recommended), or
   every package bumped in step with its rung, which needs rung 9's `src/` rule relaxed.
4. **Order.** Tag `1.0.0` now and add the ideas as minor releases (recommended), or build stage B
   first so that `1.0.0` already contains every idea.
5. **Rung 10.** Wait for L10 (recommended), or tag it sooner on a reduced gate.
6. **Conventional Commit titles and squash-only**, for the whole repository (recommended), or only
   for pull requests that touch rung 10.
7. **Containers.** Stay at rung 10 (recommended, and what rung 9's design already says), or build
   and smoke-test an image from rung 7.
8. **Who approves a release.** The two maintainers, either one approving the other's run
   (recommended), or a wider group.
