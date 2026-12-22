# Rung 10 — The implemented target

Rung 10 is the top of the ladder: the real Tutors mono-repo, not a copy of it written for the ladder. Every tracked file comes from [tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo) at one commit, and `src/` is that commit's `src/`, byte for byte. The mono-repo already uses the five source areas every earlier rung uses (`apps`, `course`, `ui`, `services`, `platform`), so rung 10 needs no rearranging. What it adds over rung 9 is everything that remains: three more applications (the catalogue, the validator and Tutors Time), course creation, learning analytics, metrics and error reporting, deployment, release engineering, and the quality gates that guard them.

Rung 9 ends with every gate run by hand. Here the same kinds of gate run on every pull request, in the mono-repo's own CI, and `pnpm check` runs the part of them that needs no Docker, account or network.

The ladder's architecture document for this rung, with C4 diagrams, the layering and the design decisions behind it, is [docs/ladder-architecture.md](docs/ladder-architecture.md). The mono-repo's own reference is [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Ladder status

| Rung | Focus | Status |
|---|---|---|
| 1 | Course folders become a static website | Completed |
| 2 | `tutors.json` contract and course validation | Completed |
| 3 | Workspace packages and dependency boundaries | Completed |
| 4 | Skeleton reader and course home page | Completed |
| 5 | Typed routes for learning-object cards | Completed |
| 6 | Themes, settings, course tree and calendar | Completed |
| 7 | Account, server and database | Completed |
| 8 | Live and dynamic learning objects | Completed |
| 9 | Quality gates and assurance checks | Completed |
| 10 | Complete Tutors system in the target structure | Completed |

## Where it comes from

| | |
|---|---|
| Source | [tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo), `main` |
| Commit | [`5042b993fc5f5b1b1638be62a11a9b81199431ac`](https://github.com/tutors-sdk/tutors-mono-repo/tree/5042b993fc5f5b1b1638be62a11a9b81199431ac) (2026-12-22, "deploy: pin production to 18.1.0") |
| Product version | 18.1.0 for the reader and the other apps; the `tutors` CLI keeps its own |

Every file is the mono-repo's, with these exceptions:

- **Left out:** `proposal.md` and `CLAUDE.md`, planning and agent notes that no check reads and no document links to.
- **Replaced:** this `README.md`. The mono-repo's own README, with its quick start and feature list, is [at the same commit](https://github.com/tutors-sdk/tutors-mono-repo/blob/5042b993fc5f5b1b1638be62a11a9b81199431ac/README.md).
- **Added, for the ladder's documents:** [docs/ladder-architecture.md](docs/ladder-architecture.md), the ladder's architecture document, and [docs/the-release.md](docs/the-release.md), about releasing the rung. The first is not called `architecture.md` because the mono-repo's `docs/ARCHITECTURE.md` would collide with it on a file system that ignores case.
- **Added, for the rung's release:** `version.txt` and `LADDER-CHANGELOG.md`, the rung's version and changelog; `tools/ladder/`, its scripts; `tests/unit/ladder-release.test.ts`.
- **Added, for the course:** `learn/`, and `tests/unit/learn.test.ts`.
- **Changed in `.gitignore`:** three lines at the end, for what `release:pack` and `learn:build` write.
- **Changed in `package.json`:** the name is `tutors-rung-10`; `check` is the rung's gate (below), the mono-repo's `check` is kept as `check:types`, and `check:all` calls `check:types` so it means what it meant before; `check:sync`, `test:rung`, `check:deep`, `release:check`, `release:pack`, `learn` and `learn:build` are new. The version stays `18.1.0`, because tests read it (see [The version](#the-version)).

The mono-repo's `.github/` comes across as part of the tree, and is inert here: GitHub runs workflows only from the root of a repository, so nothing in `rung-10-target/.github/` runs in the ladder. Tests still read those files, as they do upstream. The ladder's own CI is the repository's root `.github/workflows/check.yml`, which runs this rung's `pnpm check`.

## Run it

Rung 10 needs Node 26.13 or later (`.nvmrc` holds the exact version CI uses) and pnpm 11.24, where rungs 1 to 9 need Node 24.

```bash
pnpm install --frozen-lockfile
pnpm check                 # the gate below: builds, types, API reports, lint, dead code, the tests with coverage and floors, fuzzing
cp .env.example .env       # anonymous mode: no database, no sign-in
pnpm dev                   # the reader on :5173
```

Then open `http://localhost:5173/course/reference-course`. The reader fetches that course from `reference-course.netlify.app`, so this one step needs the network; [CONTRIBUTING.md](CONTRIBUTING.md#if-the-course-does-not-load) shows how to serve a course from your own machine instead. `pnpm dev:validator` starts the validator; the other apps start with `pnpm --filter tutors-<app> dev`.

`pnpm test:e2e` drives the reader, the catalogue and Tutors Live in a browser, as on rung 4, and is not part of `check`.

## Release it

This rung's release idea is **automation with guard rails**. release-please writes the release pull request, as on rungs 8 and 9, and the guards decide what it may do: it runs as its own GitHub App, a second person approves, tags are protected, and one switch turns it off. Several of those are settings that a maintainer has to make. [docs/the-release.md](docs/the-release.md) lists every guard, what it protects against, and which are not active yet.

```bash
pnpm release:check    # pnpm check, then: version.txt is X.Y.Z and LADDER-CHANGELOG.md describes it
pnpm check:deep       # mutation testing against its floors; the pack needs the report
pnpm release:pack     # the static reader, a manifest, the evidence, the notes and SHA256SUMS (needs GNU tar)
```

This is the release of the rung, from 1.0.0. The scripts that start `release:` and go on to claims, candidates and the harness are the mono-repo's, for the product's 18.x. On `main`, before the first release, `release:check` ends with `LADDER-CHANGELOG.md has no section for 1.0.0`. That is expected: release-please writes the section in the release pull request.

**Exercise.** On a branch, after `pnpm check`, write a section `## 1.0.0 (2026-12-22)` with one line under it in `LADDER-CHANGELOG.md` and commit it. Run `pnpm release:pack --without-deep` twice, and compare the two `SHA256SUMS`. Then commit any small change to this README and pack again. Which sums changed, although the reader's code did not? Look in the manifest and in the archive's `version.json` for why, and say what a checksum of this archive does and does not prove. Discard the branch when you are done.

## Learn

[`learn/`](learn/course.md) is a very small Tutors course about this rung: what it is and why, a reading order through the code, and the ideas behind it (release engineering, observability, and operating what you ship). `pnpm learn:build` validates it with the rung's own `tutors`, then writes `learn/json/` and a website in `learn/html/`, which git ignores. `pnpm learn` does the same, serves the course on port 8180 and opens it in this rung's reader; stop it with Ctrl+C. `tests/unit/learn.test.ts` holds that it validates, builds and has two topics.

## What the check runs

`pnpm check` is the mono-repo's CI job "Build & Test" (`.github/workflows/ci.yml`), step for step and in the same order. That job is the one every pull request upstream must pass, and it is the one that needs no Docker, secret or network. Between them its steps cover what the other rungs mean by `check`: types, layers, dead code and tests.

| Step | Script | Upstream step |
|---|---|---|
| Generate each SvelteKit app's types | `pnpm check:sync` | Sync SvelteKit apps |
| Build the reader and every package it uses | `pnpm build` | Build all packages and apps |
| Published packages' API surfaces match `reports/api/` | `pnpm api-report:check` | Check API surface reports |
| Types, with `svelte-check`, in all five apps | `pnpm check:types` | Type check (reader, catalogue, live, time, validator) |
| Build the validator | `pnpm --filter tutors-validator... build` | Build validator |
| ESLint | `pnpm lint` | Lint |
| Dead code: unused files, exports and dependencies, against `tests/architecture/known-knip.txt` | `pnpm check:knip` | Unused code and dependencies (knip) |
| Vendor ties in product code, against `tests/architecture/known-portability.txt` | `pnpm check:portability` | Vendor ties (portability) |
| Every Vitest suite, with coverage | `pnpm test:rung` | Run unit tests |
| No package below its coverage floor | `pnpm check:coverage-floors` | Check coverage floors |
| Seeded property tests | `pnpm test:fuzz` | Run fuzz tests |

Layers are among the tests: `tests/architecture/dependency-rules.test.ts` runs the rules in `tools/config/.dependency-cruiser.cjs` (areas, layers, ports, no cycles) as a ratchet against `tests/architecture/known-violations.txt`. So are the suite's own health, the completeness of the documents and the conformance of the deployment files.

`pnpm test:rung` is upstream's `vitest run --coverage` with two tests left out. The first is "release rules.json for this repository" in `tests/conformance/release-rules.test.ts`. It reads the Rule files at `HEAD` with `git show HEAD:tests/...`, a path that only works when the repository's root is the git root; here the git root is the ladder, one folder up. The rest of that file runs, against a repository it makes for itself. A second test is left out in the same way, "builds the payload release-dispatch.yml builds" in `tests/conformance/release-harness.test.ts`: the script takes the repository's name from `GITHUB_REPOSITORY`, and the test expects the mono-repo's, so it passes in the mono-repo's CI and fails in any other repository's, this one included. It passes here when run outside GitHub Actions. No floor, budget or baseline is changed.

A few tests use tools an ubuntu GitHub runner already has: `jq`, GNU `tar`, and `kubectl` or `kustomize` to render the deployment overlays. One makes a folder read-only, so the suite must not run as root, which ignores that. In an ubuntu 24.04 container with those tools, as an ordinary user, `pnpm check` passed in 56 seconds after the install; on Windows, from an empty build cache, its steps took about four minutes. A GitHub runner has fewer cores than either machine, and the job's 30-minute limit leaves room to spare.

### On Windows

Ten tests fail on Windows every time, here and in the mono-repo alike, and pass on the ubuntu runners both CI systems use. They expect `jq` on the path (`image-provenance`), spawn `pnpm` without its `.cmd` (`release-quality`), compare paths built with `/` against `path.join` (`llms`), pack the static reader with GNU `tar` options such as `--sort=name` (`static-reader`), or make a folder unwritable with `chmod`, which Windows ignores (`course-rewiring`). Two more fail on some runs: the suite-health ratchet can run past Vitest's five seconds on a Windows file system, and `course-archive-import` compares the shared temp folder while other test files write to it. Because Vitest writes no coverage report when a test fails, `check:coverage-floors` then has nothing to read. Run `pnpm check` on Linux, macOS or WSL to see it pass.

## What runs in the mono-repo, not here

The mono-repo's wider gates are all present, with their scripts, baselines and workflows. These are not part of the rung's `check`:

| Gate | Upstream | Why not here |
|---|---|---|
| Container smoke tests, devcontainer, kubeconform schema validation | `ci.yml`: container-smoke, container-smoke-fixtures, platform-conformance | Need Docker |
| End-to-end journeys against built images | `nightly.yml` | Need Docker and three browsers |
| Dependency audit | `ci.yml`: dependency-audit | Needs the npm advisory service, and on a pull request the base branch's manifests |
| Generator differential, validate corpus | `ci.yml` | Need the network for the corpus courses, and a pull request's base ref |
| Mutation of fourteen chosen modules, `check:mutation-floors` | `nightly.yml`: mutation | Run here as `pnpm check:deep`, for a release and not for each pull request |
| Mutation of changed modules, nightly sweep of every library module | `ci.yml`, `nightly.yml` | Diffs against the pull request's base; the sweep takes eighty minutes on a runner |
| Migrations never edited (`check:migrations`), tutors CLI version (`check:tutors-cli-version`), changelog entry and hint, pull request title | `ci.yml`, `tutors-cli-version.yml`, `changelog-*.yml`, `pr-title.yml` | Compare paths against a base ref as if the repository's root were the git root, or read the pull request from GitHub |
| Bundle budgets, built-server smoke, built-identity checks | `ci.yml`: bundle-budgets | Run here by hand; they build all five apps with the node adapter and start their servers, which is more than the rung's gate needs |
| UI contract (Playwright), static reader | `ci.yml` | Run here by hand with `pnpm test:e2e:reader` and `pnpm test:e2e:static-reader`, as on earlier rungs |
| EARS audit, environment contract, rendered Kubernetes policies, release claims, OpenVEX, SLOs, deploy pins | `ci.yml`, platform-conformance | Run here by hand (`pnpm test:ears:audit`, `check:env`, `check:k8s --out <dir>`, `check:release-claims`, `check:openvex`, `check:slo`, `check:deploy-pins`) and pass; they are upstream's separate jobs, not "Build & Test" |
| Release, image build, deploy, CodeQL, Scorecard, SonarCloud, zizmor | `.github/workflows/` | Need GitHub, its secrets and registries; inert in the ladder |

## The version

The ladder releases each rung as `rung-NN-vX.Y.Z`, starting at `1.0.0`. The other rungs keep that version in their root `package.json`. Rung 10's keeps `18.1.0`, the mono-repo's product version, because tests hold it there:

- `tests/conformance/release-please.test.ts` requires release-please's manifest to start from the root version, and every app that carries the product version to equal it;
- `tests/conformance/deploy-pins.test.ts` and `pnpm check:deploy-pins` require the deployment overlays to be pinned to it.

So the rung's version is beside the product's: `version.txt` holds `1.0.0`, and `LADDER-CHANGELOG.md` says what each version of the rung holds. The ladder's release-please configuration gives `rung-10-target` the release type `simple`, which writes `version.txt` and the changelog named by `changelog-path`, and leaves `package.json` and `CHANGELOG.md` alone. The product versions inside, 18.1.0 for the apps and the CLI's own, stay exactly as the mono-repo has them, and so does the mono-repo's own release work in `release/`, `.github/release-please/` and its `release:*` scripts.

## Regenerate it

Rung 10 is regenerated from the mono-repo, never edited by hand. From the ladder's root, with the mono-repo checked out beside it at `../tutors-mono-repo` and `REF` set to the commit to take:

```bash
REF=origin/main
git -C ../tutors-mono-repo fetch origin
SHA=$(git -C ../tutors-mono-repo rev-parse "$REF")

# 1. Keep the ladder's own files, then replace the tree with the mono-repo's tracked files.
#    core.autocrlf=false keeps the bytes as committed: with it on, git archive writes CRLF
#    into text files, and into binary files it takes for text.
KEEP=$(mktemp -d)
(cd rung-10-target && tar -cf - README.md package.json version.txt LADDER-CHANGELOG.md learn tools/ladder \
  docs/ladder-architecture.md docs/the-release.md \
  tests/unit/ladder-release.test.ts tests/unit/learn.test.ts) | tar -xf - -C "$KEEP"
git rm -rq rung-10-target && rm -rf rung-10-target && mkdir rung-10-target
git -C ../tutors-mono-repo -c core.autocrlf=false archive "$SHA" \
  | tar -x -C rung-10-target --anchored --exclude=proposal.md --exclude=CLAUDE.md
git add rung-10-target
git commit -m "Rung 10: regenerated from tutors-mono-repo at ${SHA:0:8}"

# 2. Prove the import is exact: no output means every file, its bytes and its mode match.
diff <(git ls-tree -r HEAD:rung-10-target | sort -k4) \
     <(git -C ../tutors-mono-repo ls-tree -r "$SHA" | grep -vE $'\t(proposal|CLAUDE)\\.md$' | sort -k4)
```

On Windows, `git` does not keep the executable bit from a tar file: if step 2 lists a `100755` file as `100644`, run `git update-index --chmod=+x` on it and amend.

Then re-apply the ladder's adaptations in a second commit, so a reviewer can read them apart:

1. Copy everything but `package.json` back from `$KEEP`, at the same paths. Update the commit, date, versions and anything else `README.md`, `docs/ladder-architecture.md`, `docs/the-release.md` and the course in `learn/` say about the tree. Leave `version.txt` and `LADDER-CHANGELOG.md` alone: release-please writes them. Add the three lines `release-artefacts/`, `learn/json/` and `learn/html/` to the end of `.gitignore`.
2. In `package.json`: `name` to `tutors-rung-10`; the mono-repo's `check` renamed to `check:types`; `check:all` calling `check:types`; `check`, `check:sync`, `test:rung`, `check:deep`, `release:check`, `release:pack`, `learn` and `learn:build` as in the copy in `$KEEP`. If upstream's "Build & Test" job has gained or lost a step, change `check` to match it, and update the table above.
3. If `.nvmrc` changed, set the same Node version for `rung-10-target` in the ladder's `.github/workflows/check.yml`; if `packageManager` changed, the pnpm version there too.
4. Run `pnpm install --frozen-lockfile` and `pnpm check` in this folder on Linux. A test that fails only because the git root is one folder up is left out of `test:rung` by name and listed here; anything else is a finding for the mono-repo, not something to patch in the ladder.
5. Update the rung 10 row and tree in the ladder's root `README.md`, and rung 10's section of `docs/the-ladder.md`.

## Structure

```text
rung-10-target/
├─ src/
│  ├─ apps/
│  │  ├─ cli/                       the tutors program; cli/npm/tutors/ is its npm package
│  │  └─ reader/ · catalogue/ · validator/ · live/ · time/
│  ├─ course/
│  │  ├─ creation/ · model/ · quiz/ · rules/ · types/
│  │  └─ generator/                 tutors-gen-lib, with tutors/ and tutors-lite/ inside
│  ├─ ui/
│  │  ├─ accessibility/ · navigation/ · primitives/ · themes/ · tours/
│  │  └─ components/src/            content/ · layout/ · structure/ · time/ · validation/
│  ├─ services/
│  │  ├─ community/                 realtime/ · realtime-supabase/ inside
│  │  ├─ course/ · data/ · time/
│  │  └─ identity/                  connect/ · sveltekit/
│  └─ platform/
│     ├─ app-config/ · identity/ · i18n/ · logger/ · metrics/
│     └─ privacy/ · rbac/ · runes/ · runtime/
├─ tests/                           every suite by kind: unit, bdd, architecture, conformance, fuzz, suite-health, …
├─ tools/                           scripts and checks, shared configs (tools/config), patches, JSR forwarding packages;
│                                   ladder/ is the ladder's: the rung's release scripts and `pnpm learn`
├─ reports/api/                     API surface reports for the published packages
├─ release/                         the product's release claims, rules and harness inputs
├─ operate/                         deploy (Kubernetes, staging compose), observability, Supabase migrations
├─ docs/                            the mono-repo's guides, and the ladder's ladder-architecture.md and the-release.md
├─ learn/                           a very small course about this rung, built by `pnpm learn:build`
├─ version.txt · LADDER-CHANGELOG.md   the rung's own version and changelog
└─ .github/                         the mono-repo's workflows: present, read by tests, never run here
```

Thirty-eight workspace packages, under their upstream names (`@tutors/tutors-model-lib`, `tutors-reader`, …), where rungs 3 to 9 use shorter names of the ladder's own. Each area's README (`src/apps/README.md` and so on) says what belongs there.

## Documentation

| Read this | When you want to |
|---|---|
| [docs/ladder-architecture.md](docs/ladder-architecture.md) | See rung 10 as the ladder describes every rung: C4 diagrams, layers, decisions |
| [docs/COURSE-PAGE-WALKTHROUGH.md](docs/COURSE-PAGE-WALKTHROUGH.md) | Follow one course page from URL to pixels. Upstream's "start here" |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Set up, find an issue, and know what a pull request upstream needs |
| [docs/guides/SCRIPTS.md](docs/guides/SCRIPTS.md) | Find a root `pnpm` script. It describes upstream's `check`, which is `check:types` here |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Look up any package, service or data flow, in depth |
| [docs/guides/testing/TESTING-OVERVIEW.md](docs/guides/testing/TESTING-OVERVIEW.md) | See the test tiers on one page |
| [docs/LOCAL-CONTAINERS.md](docs/LOCAL-CONTAINERS.md), [operate/deploy/README.md](operate/deploy/README.md) | Run in containers or deploy to a cluster |
| [docs/the-release.md](docs/the-release.md) | Release this rung: every guard rail, and what `release:check` and `release:pack` do |
| [docs/RELEASES.md](docs/RELEASES.md) | Understand how the product is released |

The climb ends here: the next step is a pull request against [tutors-mono-repo](https://github.com/tutors-sdk/tutors-mono-repo), whose `main` this rung is.
