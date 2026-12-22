# Design: every rung can be released

**Status:** approved 2026-12-22 with the changes recorded under [Decisions](#decisions). Shared
rules: [README.md](./README.md).

**Question answered:** how does a change leave this repository as something with a version, a
record of what changed, and proof that it was built and checked?

The ladder already holds that *every rung brings its own assurance*. This design adds a second
standing principle: **every rung can be released.** Releasing is not a rung. Each rung earns one
release idea that fits its theme. Rungs 1 to 7 are released by hand through one workflow. Rung 8
introduces release-please in its simplest form, rung 9 adds evidence to it, and rung 10 adds the
guard rails. Each rung also carries a very small Tutors course that explains the rung and the
ideas behind it.

## Where the ladder was before this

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
them. Rung 10 cannot honestly carry a version until it passes its own checks, so it is
regenerated from the restructured mono-repo first (approved).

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
meaning. Every one is set to `0.0.0` in rungs 3–9, and a test holds that the root is the only
version. Two consequences:

- `@tutors/app-config`'s Vite config sets `APP_VERSION` from the app's own `package.json` (rung 7
  on). It would read the rung root instead, so a running reader logs the version it was released
  as.
- Rung 9's `src/` must equal rung 8's, byte for byte (`check:src`). A version that lived inside
  `src/` would break that check at rung 9's first release of its own. Keeping the version out of
  `src/` is what lets rungs 8 and 9 be versioned separately.

Rung 10 is different: it is the mono-repo, whose reader is at 18 and whose CLI is at 5. Those
product versions stay as they are, in `package.json`, because the mono-repo's own tests read them
there. `1.0.0` is the version of the rung as a rung, and lives in `rung-10-target/version.txt`.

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
| **1** | **A version, a changelog and a tag.** | `tutors --version`; `CHANGELOG.md` with an `Unreleased` section; `LICENSE`; `pnpm release:check` (the checks pass and the changelog has a section for the version; the workflow checks that the tag is new); `pnpm release:pack` (the demo site, zipped, with checksums); `docs/the-release.md` | The CHANGELOG's shape |
| **2** | **The contract decides the bump.** | `release:check` compares `tutors-json.schema.json` and the golden `tutors.json` with the last release's and refuses a bump smaller than the difference. The schema is a release artefact | `generate-tutors-json-schema.ts`, `generator-diff.ts` |
| **3** | **One workspace, one version.** | The test that only the root has a version; `reports/api-surface.md` compared with the last release's, feeding the same bump check; `packageManager` pinned so an install is repeatable | `api-surface.ts` |
| **4** | **Build once, ship that.** | The built reader as an archive with a manifest of every file and its hash; the version shown in one marked place in the page | `release/static-reader-asset.mjs`, `release/release-manifest.mjs` |
| **5** | **Test what you ship.** | The browser tests run against the built archive, served as a visitor would get it, and not against the dev server. The route list is compared with the last release's | `static-reader-release.yml` |
| **6** | **Stored state outlives a release.** | Preferences written by the last release still load in this one; every language has every message; the accessibility checks gate the release | The harness's `persistence` and `upgrade` artefacts |
| **7** | **Configuration, migrations and going back.** | The environment contract is checked at release; a migration must leave the previous release working, so going back is possible; `/version` answers the release, the commit and the build date, and nothing else does; the built server is the artefact | `env-contract.ts`, `migrations.ts`, `build-identity.ts`, `server-smoke.ts` |
| **8** | **Two applications, one release, written by a program.** | The reader and Live are built from one tag and listed in one manifest; a contract test holds the Realtime message shapes. release-please arrives in its simplest form: it reads the commits, opens the release pull request, and merging it tags and releases | `release-manifest.mjs`, `release-changelog.ts` |
| **9** | **A release is a claim with evidence.** | Built on rung 8's release-please: `check:deep` gates the release but not ordinary pull requests; ratchets compare with the last release; the evidence (coverage, mutation scores, bundle sizes), a software bill of materials and a build provenance attestation are attached to the release | `release-candidate.ts`, `release-quality.ts` |
| **10** | **Automation with guard rails.** | Built on rung 9: release-please runs as a GitHub App, a release needs a second person, tags are protected, and a switch turns the whole thing off. The mono-repo's own product releases sit inside the rung | The mono-repo's own release work |

Rung 9's design says "container and release checks stay at rung 10, which has something to
deploy". Containers and deployment still do. Release checks no longer wait: a version, a
changelog and a checked artefact need nothing to deploy to.

Each rung's `README.md` gains a short "Release it" section and one exercise. Each release rule is
an EARS Rule in `tests/bdd/features/developer/release.feature`, numbered on from the ladder's last
Rule.

`pnpm check` keeps its promise: no Docker, no account, no network. `release:check` needs the
previous release, so it reads a small `reports/released/` folder (schema, API surface, route list),
and not the network. `pnpm release:record` writes that folder from the released tag, and a pull
request commits it. From rung 5, `pnpm release:verify` runs the browser tests against the packed
artefact; it needs a browser, so it is a script of its own that the release workflow runs.

## How rungs 1 to 7 are released: by hand, through one workflow

A person does the thinking and a workflow does the tagging.

1. A pull request moves the rung's `Unreleased` changelog entries under a new version and bumps
   the root `package.json`. This is the release pull request, written by hand.
2. It is reviewed and merged like any other.
3. A maintainer runs **Release a rung** (`release.yml`, `workflow_dispatch`) and picks the rung.

The workflow, in order:

1. Refuses unless it runs on `main`, the tag is new, and the changelog has that version's section.
2. Installs from the lockfile and runs the rung's `pnpm release:check`.
3. Runs `pnpm release:pack`, which writes `SHA256SUMS`, and from rung 5 `pnpm release:verify`.
4. Stops here on a dry run, which is the default, and prints what it would tag.
5. Waits for approval from the `release` environment.
6. Creates the release as a draft, uploads the artefacts, then publishes it, which creates the tag.

The tag comes last, so a failed build leaves nothing behind. The workflow is the same for every
rung; what it checks and packs is the rung's own two scripts, so a learner can run both locally
and a later rung can ask for more without the workflow changing.

## How rungs 8 to 10 are released: release-please, in three steps

From rung 8 the release pull request is written by a program. release-please reads the
Conventional Commits that touched the rung's folder, works out the bump, writes the changelog
section and the version, and opens a pull request. Merging it creates the tag and the GitHub
release. The learner has made seven releases by hand by then, so each thing it does is a step they
recognise.

| Rung | What release-please does there |
|---|---|
| **8** | The simplest form: one configuration file, one manifest, the default workflow token. The release pull request, the tag and the release notes. A second job runs `release:check` and `release:pack` on the tag and attaches the artefacts |
| **9** | The same, plus evidence: the deep checks must pass on the tagged commit before the release is published, and the release carries the evidence bundle, a bill of materials and a provenance attestation |
| **10** | The same, plus the guard rails below |

Configuration is at the repository root, because GitHub only runs workflows from there. One file
lists the three rungs, so what each rung adds is visible side by side:

```json
{
  "include-component-in-tag": true,
  "packages": {
    "rung-08-live": { "release-type": "node", "component": "rung-08" },
    "rung-09-testing-the-tests": { "release-type": "node", "component": "rung-09" },
    "rung-10-target": { "release-type": "simple", "component": "rung-10" }
  }
}
```

The tag format is the one the hand workflow uses, so moving an earlier rung to release-please
later would not rename a tag.

### The guard rails

"With safety in mind" means these, each a setting or a few lines, each explained in rung 10's
`docs/the-release.md`. The ones that are plain good practice (pinned actions, least permission,
dry run by default) apply to every release workflow from the start; the rest arrive at rung 10:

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

## A small course in every rung

Each rung carries a very small Tutors course in `learn/`, laid out like the
[reference course](https://github.com/tutors-sdk/tutors-reference-course). It is for experienced
students of software and is deliberately not comprehensive. It has two topics:

1. **This rung.** What the rung is about, why it matters, and the problem it solves.
2. **The companion.** The ideas behind the rung at a high level. Where rung 8 introduces
   release-please, its companion gives an overview of continuous integration, automation and
   continuous delivery.

| Rung | Companion subjects |
|---|---|
| 1 | Static site generation: parse, model, render. Composition roots and dependency direction. Versions, changelogs and tags |
| 2 | Data contracts and schemas. Golden files. Semantic versioning as a promise |
| 3 | Modularity, workspaces and monorepos. Architecture rules as tests. Public surfaces |
| 4 | Client rendering against server and static rendering. Build tools and bundlers. Build artefacts |
| 5 | Routing and URLs as an interface. Component layers. Testing the artefact and not the source |
| 6 | Design tokens and theming. Internationalisation. Accessibility. Client-side state that persists |
| 7 | Authentication against authorisation. Sessions and OAuth. Row-level security. Configuration, migrations and rollback |
| 8 | Realtime: publish and subscribe, presence. Ports and adapters. Continuous integration, automation and continuous delivery |
| 9 | Mutation and property testing. Ratchets. Supply-chain evidence: bills of materials and provenance |
| 10 | Release engineering at scale: release candidates, observability, operating what you ship |

The course is built by the rung's own program: `pnpm learn` runs the rung's `tutors` on `learn/`,
and a test holds that it builds (and, from rung 2, that it validates). Rung 1 turns it into a
website; from rung 4 `pnpm learn` opens it in the rung's own reader.

## Rung 10 must pass first

A `1.0.0` on a tree that fails its own checks would contradict everything the nine rungs below it
teach. Rung 10 is regenerated from the restructured mono-repo (**L10** in the shared plan, now
approved), must pass its own `pnpm check`, and joins the `Check` matrix before it is released.

## The pull requests

Everything is built first; `1.0.0` is tagged once, at the end, on trees that already contain every
idea.

| PR | Contents |
|---|---|
| **Release thread** | Rungs 1–9: versions to `1.0.0`, inner versions to `0.0.0`, and the nine ideas, one commit per rung. The principle added to `the-ladder.md` and the root README. This design as `docs/design/release-readiness.md` |
| **Courses** | `learn/` in all ten rungs, with `pnpm learn` and its test |
| **Rung 10** | `rung-10-target/` regenerated from the mono-repo, passing `pnpm check`, in the `Check` matrix |
| **Workflows** | `release.yml` for rungs 1–7; release-please configuration, manifest and workflow for rungs 8–10; a pull request title check; zizmor |
| — | Maintainer: the settings below, dry runs, then `rung-01-v1.0.0` to `rung-10-v1.0.0` |

## Maintainer steps

None of these can be done from a pull request.

1. Allow squash merging only.
2. Protect `main`: pull request required, the nine `Check` jobs required.
3. Set the default workflow token to read-only and stop workflows approving pull requests.
4. Add the tag ruleset for `rung-*` and turn on release immutability.
5. Create the `release` environment with its approvers.
6. Set the variable that turns release-please on. For rung 10's guard rails, install the release
   App on this repository and add its id and key as secrets.

## Risks

- **Carrying ideas up is repetitive.** Rung 1's idea is the same change nine times. This is how the
  ladder already works, but it is the main cost of this design.
- **Rung 9's manifest.** Any change inside `src/` at rung 8 or below needs rung 9's `src/` and
  manifest brought along. The release scripts live in `tools/`, outside `src/`, to keep it rare.
- **Two release mechanisms.** A hand workflow for seven rungs and release-please for three is more
  to maintain than either alone. It is the price of teaching the steps before automating them.
- **Scope.** The root README says the ladder considers QA, deployment and operations only lightly.
  This widens it.
- **Draft releases and tags.** The hand workflow relies on a draft release creating its tag only
  when published. That is proved on a fork before it is used here.

## Decisions

Decided on 2026-12-22:

1. **release-please arrives at rung 8** in a very simple form and is built on at rungs 9 and 10.
   Rungs 1–7 are released by hand through the workflow.
2. **Build every idea first**, then tag `1.0.0` once.
3. **Rung 10 is regenerated** from the mono-repo.
4. **Inner package versions are `0.0.0`**, with one version at the rung's root.
5. **Every rung carries a small course**, as described above.

Taken as recommended unless changed:

6. Tags are `rung-03-v1.0.0`.
7. Conventional Commit pull request titles and squash-only merging, for the whole repository.
8. Containers stay at rung 10.
9. A release is approved by one of the two maintainers, who is not the person who started it.
