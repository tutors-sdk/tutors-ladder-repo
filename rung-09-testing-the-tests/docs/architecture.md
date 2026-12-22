# Rung 9: architecture

Rung 9 is rung 8's product with a second layer of checks around it. A student can still build a
course with `tutors build`, read it in the reader, sign in, lock topics, see who is online and watch
Tutors Live, exactly as at rung 8, because `src/` is rung 8's to the byte (line endings aside). What
is new is aimed at the suite rather than the product: mutation testing, seeded property tests, an
audit of the requirements' wording, a health check of the tests themselves, coverage floors, a
corpus course compared with a snapshot, a bundle budget and an accessibility sweep. Their limits
live in `reports/` and only tighten. A contributor runs `pnpm check` before a commit,
`pnpm check:deep` before a merge (the release job runs it too, and the release needs its report),
and `pnpm test:e2e` for the browser. Each gate is explained, with
a failure you can reproduce, in [the-assurance.md](the-assurance.md).

What changed since [rung 8](../../rung-08-live/docs/architecture.md):

- No change to `src/`, which a test proves: `tests/conformance/src-unchanged.test.ts` hashes every
  file against `tests/conformance/rung-8-src.sha256`.
- New gates in `tools/scripts/checks/`: `ears-audit.ts`, `suite-health.ts` with `ladder-lessons.ts`,
  `coverage-floors.ts`, `mutation-floors.ts`, `generator-corpus.ts`, `bundle-budget.ts`,
  `ratchets.ts` and `src-unchanged.ts`.
- New suites in `tests/`: `fuzz`, `suite-health`, `conformance`, `generator`, `performance` and
  `a11y`, with the worked failures in `tests/worked-failures/`.
- New configuration: `stryker.config.json`, `vitest.config.mutation.ts`, `vitest.config.fuzz.ts`,
  coverage in `vitest.config.ts`, and an `a11y` project in `playwright.config.ts`.
- A new folder, `reports/`, for every floor, budget and list of known findings.
- `pnpm check` now measures coverage; `pnpm check:deep` is new.
- The release kit, carried up from rung 8 (`tools/release/`, Rules 0064 to 0084), and two parts of
  its own: `release:pack` gathers what the checks measured into an evidence file
  (`tools/release/evidence.ts`), and `release:record` records the floors so that `release:check`
  refuses floors looser than the last release's (`tools/release/floors.ts`). A bill of materials
  and a provenance attestation are added by the release job ([the-release.md](the-release.md)).

## System context

The product's context is rung 8's: students and lecturers use the reader and Tutors Live, authors
build courses with the CLI, and the server stores accounts and activity in Supabase. See
[rung 8's system context](../../rung-08-live/docs/architecture.md#system-context). What rung 9 adds is a
second kind of user, the contributor, whose system is the repository's checks.

```mermaid
C4Context
  title Rung 9: who uses what
  Person(student, "Student", "Reads courses, answers quizzes")
  Person(contributor, "Contributor", "Changes the code or the tests")
  System(tutors, "Tutors (rung 8's product)", "CLI, reader, Tutors Live")
  System(checks, "The checks", "pnpm check, check:deep, test:e2e")
  System_Ext(supabase, "Supabase", "Accounts and activity; stubbed in every check")
  Rel(student, tutors, "Uses")
  Rel(contributor, checks, "Runs")
  Rel(checks, tutors, "Tests")
  Rel(tutors, supabase, "Stores in")
```

None of the checks needs Supabase, Docker, an account or the network: the routes are tested over
PGlite, and the browser tests over a stub (rung 7's design, unchanged).

## Containers

The containers are rung 8's: the CLI, the generated `tutors.json` and static site, the reader with
its server routes, Tutors Live, Postgres and Realtime. See
[rung 8's containers](../../rung-08-live/docs/architecture.md#containers). Rung 9 adds no container. It
adds tools that run beside them, which the diagram below places against what they examine. For
legibility it draws one arrow from each: Vitest also tests the reader's server routes, Playwright
drives the reader as well as Live, and every check reads its limits from `reports/`. Stryker's
modules are the reader's routes and server helpers and packages the reader composes (the Realtime
gateway, Live's activity store, the quiz format, the sanitiser).

```mermaid
C4Container
  title Rung 9: the checks against rung 8's containers
  System_Boundary(product, "Rung 8's product (unchanged)") {
    Container(cli, "tutors CLI", "Node, TypeScript", "build, website, validate")
    Container(reader, "Reader", "SvelteKit", "Pages and server routes")
    Container(live, "Tutors Live", "SvelteKit", "Live activity")
  }
  System_Boundary(gates, "Rung 9's checks") {
    Container(vitest, "Vitest with coverage", "Vitest 3, V8", "Every unit, BDD and security test")
    Container(stryker, "Stryker", "Stryker 10, vitest-runner", "Mutation testing")
    Container(playwright, "Playwright and axe", "Playwright", "Browser journeys and the sweep")
    ContainerDb(reports, "reports/", "JSON and text", "Floors, budgets, known findings")
  }
  Rel(vitest, cli, "Tests")
  Rel(stryker, reader, "Mutates server modules")
  Rel(playwright, live, "Drives, built")
  Rel(vitest, reports, "Floors")
```

## Components

The part rung 9 introduces is the gates. They split by cost. The quick gate runs before every
commit, in minutes, with nothing installed beyond `pnpm install`. The deep gate runs mutation
testing and the builds, which take tens of minutes, and is run before a merge. The browser gate
needs the apps built and served.

```mermaid
C4Component
  title Rung 9: the gates and what they read
  Container_Boundary(quick, "pnpm check") {
    Component(types, "check:types, layers, deadcode", "tsc, dependency-cruiser, knip", "Rung 8's gates")
    Component(ratchets, "ratchets.ts", "git show", "Refuses a loosened limit")
    Component(suite, "Vitest with coverage", "vitest.config.ts", "Runs every suite below")
    Component(health, "suite-health.ts, ears-audit.ts", "TypeScript compiler, Gherkin", "Test and requirement lints")
    Component(conf, "src-unchanged.ts", "SHA-256", "src/ is rung 8's")
    Component(corpus, "generator-corpus.ts", "tutors build, website", "Output against a snapshot")
    Component(covfloors, "coverage-floors.ts", "json-summary", "Floors not stale")
  }
  Container_Boundary(deep, "pnpm check:deep") {
    Component(fuzz, "tests/fuzz", "fast-check", "Seeded property tests")
    Component(mutation, "Stryker", "vitest.config.mutation.ts", "Mutants against chosen suites")
    Component(mutfloors, "mutation-floors.ts", "mutation.json", "Score per module")
    Component(bundle, "bundle-budget.ts", "gzip", "Bytes a browser downloads")
  }
  Container_Boundary(e2e, "pnpm test:e2e") {
    Component(a11y, "tests/a11y", "axe", "Every page kind, three looks")
  }
  Rel(suite, health, "Runs as tests")
  Rel(suite, conf, "Runs as a test")
  Rel(suite, corpus, "Runs as a test")
  Rel(mutation, fuzz, "Runs among its suites")
  Rel(mutation, mutfloors, "mutation.json")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

Every check that compares with a number or a list reads it from `reports/` (the coverage floors,
the mutation floors, the bundle budgets, and the known findings of the EARS audit, suite health and
the sweep), and `ratchets.ts` reads all of them against the last commit; the Data section below
lists the files. The suite-health, EARS, conformance and generator checks each have a command of their own
(`pnpm check:suite-health`, `check:ears`, `check:src`, `check:generator`), and a test that calls the
same function, so `pnpm check` runs them without a separate step.

## The workspace and its rules

The workspace is rung 8's, and so are its rules, in `.dependency-cruiser.cjs`, checked by
`pnpm check:layers`. Packages are shown by their `@tutors` names, grouped by area folder; an arrow
is a direction a dependency may point.

```mermaid
flowchart TB
  subgraph apps["src/apps"]
    cli["cli"]
    reader["reader"]
    liveapp["live"]
  end
  subgraph ui["src/ui"]
    components["ui-components"]
    navigators["ui-navigators"]
    primitives["ui-primitives"]
    themes["themes"]
    a11y["a11y"]
  end
  subgraph services["src/services"]
    course["course"]
    data["data-api"]
    community["community"]
    realtime["realtime"]
    realtimesb["realtime-supabase"]
    connect["connect"]
    idsk["identity-sveltekit"]
  end
  subgraph platform["src/platform"]
    runes["runes"]
    i18n["i18n"]
    rbac["rbac"]
    identity["identity"]
    logger["logger"]
    runtime["runtime"]
    privacy["privacy"]
    appconfig["app-config"]
  end
  subgraph coursepk["src/course"]
    gen["gen"]
    rules["rules"]
    quiz["quiz"]
    model["model"]
    types["types"]
  end
  apps --> ui
  apps --> services
  apps --> platform
  apps --> coursepk
  components --> navigators --> primitives
  ui --> themes
  ui --> a11y
  ui --> services
  services --> platform
  services --> coursepk
  platform --> coursepk
  gen --> model --> types
  gen --> types
  rules --> types
  quiz --> rules
```

The rules, in plain words:

- **course-types-import-nothing**: the serialised course contract depends on nothing.
- **course-does-not-import-apps-or-ui**: the course packages know nothing of apps, services or UI.
- **rules-knows-no-generator**, **site-knows-no-authoring**: validation and static rendering stay
  independent of how a course is generated.
- **platform-imports-no-services-ui-or-apps**, **services-import-no-ui**: each layer points down.
- **primitives-import-no-navigation-or-components**, **navigation-imports-no-components**,
  **themes-and-accessibility-import-no-other-ui**: the UI's own order.
- **only-apps-compose**, **apps-import-no-other-app**: apps are composition roots, and Tutors Live
  imports nothing of the reader.
- **browser-packages-do-not-import-generator**, **browser-packages-use-no-node-builtin**,
  **browser-reaches-no-server-module**, **private-env-only-on-the-server**: what a browser loads
  carries no file system, no server module and no secret.
- **database-client-in-two-places**, **identity-provider-only-in-its-adapter**: Supabase and Better
  Auth stay behind their adapters.
- **tools-are-not-imported**, **workspace-imports-resolve**, **no-circular**, **no-orphans**.

`tests/architecture/packages.test.ts` proves the same boundaries from the package manifests. Rung 9
adds one rule of its own, outside dependency-cruiser: the checks in `tools/scripts/checks/` and the
suites in `tests/` may change, `src/` may not.

## How it works

**A floor is checked and ratcheted.** Coverage is the example; mutation and the bundle budget work
the same way with their own files. Vitest reads the floors from `reports/coverage-floors.json` as its
thresholds, so the run itself fails below one. `coverage-floors.ts` then fails if a measure has
risen more than `staleMargin` points above its floor, so a floor cannot be left far below the truth.
`ratchets.ts` compares the file with the last commit and refuses a floor lowered or removed.

```mermaid
sequenceDiagram
  actor C as Contributor
  participant V as Vitest (coverage)
  participant F as reports/coverage-floors.json
  participant CF as coverage-floors.ts
  participant R as ratchets.ts
  participant G as git (HEAD)
  C->>R: pnpm check (check:ratchets)
  R->>G: git show HEAD:./reports/coverage-floors.json
  R->>F: read the working copy
  alt a floor lowered or removed
    R-->>C: lowered: ... and exit 1
  end
  C->>V: pnpm test:coverage
  V->>F: thresholds, per package
  alt below a floor
    V-->>C: ERROR: Coverage for ... does not meet ... threshold
  end
  V->>CF: coverage/coverage-summary.json
  CF->>F: compare
  alt a measure staleMargin above its floor
    CF-->>C: stale-floor: raise it (--update)
  else
    CF-->>C: coverage floors hold
  end
```

**A mutant is judged.** Stryker copies the rung into `.stryker-tmp/`, changes one thing in a mutated
module, and runs only the tests that reached it. Rung 9 found that pnpm's workspace links in the copy
led back to the original `src/`, so `vitest.config.mutation.ts` points every `@tutors` package at the
copy's own source; `mutation-floors.ts` fails a survivor that ran no test, which is how that fault
showed.

```mermaid
sequenceDiagram
  participant S as Stryker
  participant T as Vitest (vitest.config.mutation.ts)
  participant M as Mutated module (sandbox)
  participant MF as mutation-floors.ts
  participant F as reports/mutation-floors.json
  S->>T: dry run, coverage per test
  T-->>S: which tests reach which mutant
  loop each mutant
    S->>M: activate the mutant
    S->>T: run the tests that reach it
    T-->>S: a test failed (killed) or none did (survived)
  end
  S->>MF: reports/mutation/mutation.json
  MF->>F: score per module against its floor
  alt survived having run no test
    MF-->>S: ran-no-tests, exit 1
  else below a floor
    MF-->>S: below-floor, exit 1
  end
```

**A worked failure fails.** `tools/scripts/worked-failures.ts` reads
`tests/worked-failures/manifest.json`, checks that `the-assurance.md` still quotes each patch,
command and expected line, applies the patch with `git apply` (outside any repository, so it works
in an extraction too), runs the command, requires a failure that prints the expected lines, and
reverses the patch whatever happened.

```mermaid
sequenceDiagram
  actor C as Contributor
  participant W as worked-failures.ts
  participant D as docs/the-assurance.md
  participant G as git apply
  participant K as The gate's command
  C->>W: pnpm check:worked-failures
  loop each entry in manifest.json
    W->>D: quotes the patch, command, expected lines?
    W->>G: apply the patch
    W->>K: run it
    K-->>W: exit code and output
    W->>W: must fail, must print every expected line
    W->>G: apply -R, then the entry's after step
  end
  W-->>C: all fail as documented, or which do not
```

## Data

Rung 9 adds no course type and no table; the model and the schema are rung 8's
([rung 8's data](../../rung-08-live/docs/architecture.md#data)). Its own data is the files in `reports/`
and the manifests beside the tests.

```mermaid
classDiagram
  class MutationFloors {
    staleMargin: number
    files: module path to floor
  }
  class CoverageFloors {
    staleMargin: number
    global: statements, branches, functions, lines
    packages: glob to the four floors
  }
  class BundleBudgets {
    headroom: number
    apps: app to jsGzipBytes, cssGzipBytes, largestJsChunkGzipBytes
  }
  class KnownFindings {
    ears-audit-baseline.txt
    suite-health-known-findings.txt
    a11y-known-violations.txt
  }
  class SrcManifest {
    rung-8-src.sha256: hash and path per file
  }
  class WorkedFailure {
    gate: string
    patch: string
    command: string
    expect: string[]
    after?: string
    needsGit?: boolean
  }
  class Ratchets {
    floors only rise
    budgets only fall
    known findings only shrink
    the manifest never changes
  }
  Ratchets ..> MutationFloors
  Ratchets ..> CoverageFloors
  Ratchets ..> BundleBudgets
  Ratchets ..> KnownFindings
  Ratchets ..> SrcManifest
```

## Design decisions

**1. The product does not change, and a test proves it.**
- **Decision:** `src/` stays rung 8's; `src-unchanged.ts` hashes it against a committed manifest.
- **Context:** a rung that tests the tests must show the faults its checks catch are in the code
  that was tested, not in a version quietly fixed along the way.
- **Alternatives considered:** fixing bugs as they were found; comparing with rung 8 through git.
- **Why:** a fixed bug would turn a finding into a silent change. A hash manifest needs no git, so
  the proof works in a `git archive` extraction.
- **Consequences:** the two bugs the property tests found are recorded as `it.fails` tests and known
  findings. Line endings are read as LF, so a Windows checkout hashes the same.
- **Revisited in:** [rung 10](../../rung-10-target/), which is free to change `src/`.

**2. Every limit lives in `reports/` and only tightens.**
- **Decision:** floors, budgets and known findings are files in `reports/`, and `ratchets.ts`
  refuses a change that loosens one against the last commit.
- **Context:** the easiest way to pass a floor is to lower it.
- **Alternatives considered:** limits inside each tool's configuration; relying on review.
- **Why:** one folder is one place to review, and a check catches what review misses. The mono-repo
  enforces the same rule in review; the ladder makes it a command.
- **Consequences:** a floor that is too low is also caught (`staleMargin`), so floors are raised in
  the change that earns them. A loosening committed in one step passes against HEAD; `--base main`
  catches it.
- **Revisited in:** rung 10, which runs it in CI on every pull request.

**3. Quick and deep gates are split by cost.**
- **Decision:** `pnpm check` keeps rung 1's promise (minutes, no Docker, account or network) and
  now includes coverage; mutation, fuzzing and the builds are `pnpm check:deep`.
- **Context:** a full mutation run takes tens of minutes.
- **Alternatives considered:** one gate; coverage in the deep gate only.
- **Why:** a gate people skip protects nothing. Coverage is in the quick gate because a floor that
  is checked only sometimes is loosened the rest of the time (from the design's As built).
- **Consequences:** `pnpm check` is slower than rung 8's; the timings are in the-assurance.md.
- **Revisited in:** the release job, which runs the deep gate before every rung 9 release and
  packs what it measured; rung 10, which also runs it on a machine every night.

**4. Mutation floors are per module, on modules chosen by hand.**
- **Decision:** Stryker mutates thirteen modules (the Realtime gateway, the routes that write, the
  quiz format and scoring, the sanitiser) and each has its own floor.
- **Context:** a total lets a strong module hide a weak one.
- **Alternatives considered:** mutating everything; one global score.
- **Why:** these are where a mistake costs most; a full sweep needs a nightly machine.
- **Consequences:** low scores (validation, diagnosis, live activity) are recorded as floors rather
  than fixed. Static mutants are ignored.
- **Revisited in:** rung 10, with a nightly sweep.

**5. Stryker's sandbox resolves workspace packages to its own copy.**
- **Decision:** `vitest.config.mutation.ts` aliases every `@tutors` export to the sandbox's source,
  and `mutation-floors.ts` fails a survivor that ran no test.
- **Context:** the first run scored the Realtime gateway 0: pnpm's links in the copy led to the
  original, unmutated files.
- **Alternatives considered:** Stryker's in-place mode, which edited `src/` itself and was very slow;
  a resolver plugin, which made the dry run eleven minutes.
- **Why:** aliases are plain Vite configuration, derived from the packages' own `exports`, and a
  test checks they resolve to the same files as Node does.
- **Consequences:** a new package is picked up without editing the config.
- **Revisited in:** none planned.

**6. Worked failures are executed, not just written.**
- **Decision:** every gate's example failure is a patch in `tests/worked-failures/` that
  `pnpm check:worked-failures` applies, runs and reverses, requiring the output the document shows.
- **Context:** an example in a document goes stale without anyone noticing.
- **Alternatives considered:** examples in prose only; running them in `pnpm check`.
- **Why:** a quoted output that is checked stays true. Three of them build or mutate, which is too
  slow for the quick gate.
- **Consequences:** a change to a gate's messages means updating the manifest and the document.
- **Revisited in:** rung 10, which can run it on a schedule.

**7. The generator corpus is compared with a snapshot, not the base branch.**
- **Decision:** `generator-corpus.ts` compares output for the synthetic course with a committed
  snapshot, a page's text stored as lines.
- **Context:** the mono-repo builds the base branch's generator and the change's, and every
  difference must be claimed.
- **Alternatives considered:** lifting that comparison whole.
- **Why:** a snapshot needs neither git nor the network, so it fits the quick gate.
- **Consequences:** the reviewer reads the snapshot's diff instead of a list of reasons.
- **Revisited in:** none planned for the ladder.

## For contributors

Start with [the-assurance.md](the-assurance.md), which explains each gate and how it fails. Then:

- `pnpm check` before every commit. It runs the types, layers, dead code, the ratchets, every Vitest
  suite with coverage, the coverage floors, and then the API-surface test without coverage.
- `pnpm check:deep` before a merge: fuzzing, mutation and its floors, both builds, the bundle
  budget. Open `reports/mutation/index.html` to see what survived.
- `pnpm test:e2e` for the browser journeys and the accessibility sweep.
- `pnpm check:worked-failures` when you change a gate.
- `pnpm release:check`, `pnpm check:deep`, then `pnpm release:pack` to make what a release makes,
  the evidence file included ([the-release.md](the-release.md)).

Which test guards what: `tests/conformance` guards `src/`; `tests/suite-health` guards the suite
(skipped, focused, empty or uncollected tests, Rule wording, the floors' own logic and the ratchets);
`tests/generator` guards the generators' output; `tests/fuzz` guards the quiz format, notebooks and
the writing routes; `tests/a11y` guards every kind of page. The release is guarded as on rung 8:
`tests/bdd/features/developer/release.feature` (Rules 0064 to 0074 and 0076 to 0084) and
`upgrade.feature` (Rule 0075), `tests/contract/realtime.test.ts`, `tests/e2e/version.spec.ts`, and
`tests/unit/release*.test.ts`, of which `release-evidence.test.ts` covers the evidence and the
floors. `tests/unit/cli.test.ts` runs the CLI in the test's own process, so its coverage is measured.

Common mistakes the checks catch: an `it.skip` or `.only` left behind; a Rule whose title lost its
"shall"; a test file no runner collects; a floor lowered to make a change pass; a known finding added
instead of fixed; a golden input saved with Windows line endings; a browser test waiting for
`networkidle`; an edit to `src/`; a floor lowered between two releases, each commit holding against
the one before (`release:check`); a release packed without `check:deep`'s report (`release:pack`).

## Deliberately left out

- **Lighthouse, load tests, the container, and the mono-repo's release harness** (which starts
  the deployed release against a migrated database). They need something deployed: rung 10.
- **Release candidates.** A release goes from its pull request to a published version: rung 10.
- **A nightly mutation sweep of every module.** It needs a machine to run it: rung 10.
- **CI.** Every gate here is run by hand; rung 10 runs them on each pull request.
- **Fixes for what the checks found.** Two bugs in `src/` and the weak mutation scores are recorded,
  not fixed, because rung 9 does not change the product.
- **Screen-reader testing.** axe finds only what an automated check can; nothing here replaces a
  person.
