# Testing the tests

Every rung so far has asked whether the code does what the requirements say, and answered with a
test. By rung 8 there are about a thousand of them, and they all pass. That is the problem this rung
takes up: a suite that passes says nothing about the suite. A test that asserts nothing passes. So
does a test that is skipped, a requirement nobody can check, a page nobody opens, and a module whose
every line runs while nothing looks at what it returns. Rung 9 adds no product feature. `src/` is
rung 8's, and every new check here has the suite as its subject.

The question each one asks:

| Check | The question | Where it runs |
|---|---|---|
| `src/` is rung 8's | Did this rung change the product? | `pnpm check` |
| Suite health | Are tests skipped, focused, empty, or never collected? | `pnpm check` |
| EARS audit | Is each requirement one well-formed sentence, and proven? | `pnpm check` |
| Coverage floors | Has tested code become untested? | `pnpm check` |
| Generator corpus | Did the output change for a real course? | `pnpm check` |
| Ratchets | Was a floor, a budget or a list of known findings loosened? | `pnpm check` |
| Fuzzing | What about the inputs nobody thought of? | `pnpm check:deep` |
| Mutation floors | If the code were wrong, would a test fail? | `pnpm check:deep` |
| Bundle budget | Did the page get heavier? | `pnpm check:deep` |
| Accessibility baseline | Does every kind of page pass axe, in every look? | `pnpm test:e2e` |

`pnpm check` stays what it has been since rung 1: quick enough to run before every commit, with no
Docker, no account and no network. It now runs the suite with coverage. `pnpm check:deep` holds what
takes longer, and is run before a change is merged rather than before it is committed.
⟨TIMINGS⟩

Each section below ends with a **worked failure**: a patch that breaks the code or weakens a test,
the command that catches it, and what that command prints. They are in `tests/worked-failures/`, and
`pnpm check:worked-failures` applies each one, runs its command, requires the failure and the lines
quoted here, and takes the patch out again. A worked failure in a document that nobody runs goes
stale without anyone noticing; this one is run.

## 1. Numbers that only move one way

A floor is a number a check compares with. The trouble with a floor is that the easiest way to pass
the check is to change the number. So every number a check here compares with lives in `reports/`:

```text
reports/
├─ coverage-floors.json            the lowest coverage allowed, in total and for each package
├─ mutation-floors.json            the lowest mutation score allowed, for each mutated module
├─ bundle-budgets.json             the largest client bundle allowed, for each app
├─ ears-audit-baseline.txt         requirements known not to meet the audit
├─ suite-health-known-findings.txt tests known to be unhealthy, and bugs known to be in src/
└─ a11y-known-violations.txt       accessibility violations known to be on a page
```

and `pnpm check:ratchets` (`tools/scripts/checks/ratchets.ts`) compares each with what was last
committed, and refuses a change that loosens one: a floor lowered or removed, a budget raised, a line
added to a list of known findings, or the margin that keeps a floor honest widened. Tightening is
always allowed. `--base main` compares a branch with where it started, which is how a reviewer would
run it.

A floor that is too low is nearly as bad as one that is lowered: the suite could lose a lot before
the check noticed. So the floors carry a `staleMargin`. Once a measure rises that far above its
floor, the floor check fails until the floor is raised to match (`--update` does it), and a floor is
raised in the change that earned it. Every floor here was set from a measured value less a small,
stated margin, and from a value that did not move between runs.

**Worked failure.** Lower a mutation floor by a point:

```diff
⟨RATCHETS-PATCH⟩
```

```text
$ node tools/scripts/checks/ratchets.ts
⟨RATCHETS-OUTPUT⟩
```

`ratchets.patch`. This one compares with the last commit, so it needs history; in a `git archive`
extraction the check says there is nothing to compare with, and the worked failure is skipped.

## 2. `src/` is rung 8's

A rung that is about the tests must not quietly fix the code, or its proof that the tests notice a
fault would be a proof about different code. `tests/conformance/rung-8-src.sha256` lists every file
of rung 8's `src/` at 88922ae with the SHA-256 of its content, line endings read as LF, in the form
`sha256sum` writes. `tools/scripts/checks/src-unchanged.ts` hashes the working tree's `src/` the
same way (leaving out what a build or `pnpm install` writes) and names every file changed, missing or
added. It needs no git, so it works in a copy of rung 9 alone, and the test in
`tests/conformance/src-unchanged.test.ts` runs it in `pnpm check`. The manifest is ratcheted too: it
may not change at all.

When a new check here found a bug in `src/`, the bug stayed. It is recorded as a test that states
what should happen and is expected to fail (`it.fails`), listed in the known findings, and described
under "What the checks found", below.

**Worked failure.** Change one comment:

```diff
⟨SRC-PATCH⟩
```

```text
$ node tools/scripts/checks/src-unchanged.ts
⟨SRC-OUTPUT⟩
```

`src-unchanged.patch`.

## 3. Suite health

`tools/scripts/checks/suite-health.ts` is lifted from the mono-repo. It reads every test file with the
TypeScript compiler, not a regular expression, and reports a test that is skipped (`.skip`,
`.todo`, `xit`), focused (`.only`, which silently skips everything else), has no assertion, or sits
in a file no runner collects. It reads the runners' own configuration to know what is collected: each
Vitest project and each Playwright project. The ladder's configs use brace globs
(`tests/{unit,bdd}/**`), so the lift gained brace expansion.

Beside it, `tools/scripts/checks/ladder-lessons.ts` holds what this repository learnt the hard way,
each a mistake that passed every gate at the time:

- **networkidle.** Chromium never reports an idle network once a page has sent a keepalive request,
  and a signed-in reader page sends one. A browser test that waits for `networkidle` there waits
  until it times out.
- **project order.** Tutors Live's browser journeys must run after the signed-in ones, as both reset
  the one persistence stub.
- **slow test.** The API-surface test builds a TypeScript program per entry point, and needs a
  timeout of at least 120 seconds.
- **CRLF.** A golden input saved with Windows line endings fails a byte-for-byte comparison on every
  other checkout. It has bitten twice. Any file under the golden inputs with a CR is reported.
- **known failure.** A test declared with `.fails` passes while the bug it describes is there. Each
  is listed in the known findings, so the list of known bugs can only shrink.

Findings already present when the check arrived are in `reports/suite-health-known-findings.txt`. A
new one fails, and so does a listed one that has been fixed, so the line is deleted.

**Worked failure.** Skip a test:

```diff
⟨SUITE-PATCH⟩
```

```text
$ ⟨SUITE-COMMAND⟩
⟨SUITE-OUTPUT⟩
```

`suite-health.patch`.

## 4. The EARS audit

Since rung 3 each requirement has been a Gherkin `Rule` whose title is the requirement, proven by
the scenarios under it. EARS (the Easy Approach to Requirements Syntax) gives such a sentence five
shapes: always (*The reader shall…*), on an event (*When…, the reader shall…*), in a state
(*While…*), for an unwanted event (*If…, then…*) and for an option (*Where…*). Each has exactly one
"shall", after the name of the system that does it. `tools/scripts/checks/ears-audit.ts`, lifted from
the mono-repo, checks each Rule's title against the shape its `@ears-*` tag claims, that the steps
file binds every Rule, and that a Rule about a state or an option has a scenario with it
(`@active`) and one without it (`@inactive`).

Run over rung 8, it found 19 Rule titles that were not one EARS sentence naming its system, and four
state or option Rules with only one side proven. The titles were reworded, in the feature and its
steps alike, without changing what any Rule requires, and the missing tags were added to scenarios
that already proved each side. Six Rules prove their two sides in a way the audit cannot see (one
scenario with both); they are listed in `reports/ears-audit-baseline.txt`. Rules 0059 and 0060, the
whiteboard's save and its failure, were checked against their forms: 0059 is event-driven and was
reworded to name the reader; 0060 is a correct unwanted-behaviour Rule and is unchanged.

**Worked failure.** Write a requirement that does not say "shall":

```diff
⟨EARS-PATCH⟩
```

```text
$ node tools/scripts/checks/ears-audit.ts
⟨EARS-OUTPUT⟩
```

`ears-audit.patch`. The steps file still names the old title, so the audit also reports the Rule as
unbound: the requirement and its proof have come apart.

## 5. Coverage floors

`pnpm check` now runs the suite with V8 coverage over every source file in `src/`, including files
no test imports, which then count as zero rather than being invisible. Vitest fails the run when a
package falls below its floor in `reports/coverage-floors.json`, and
`tools/scripts/checks/coverage-floors.ts` (lifted) fails when one has risen past its stale margin.

⟨COVERAGE-TABLE⟩

Coverage says a line ran, not that anything looked at what it did. That is the next section's
question. A floor here only says that tested code has not become untested.

**Worked failure.** ⟨COVERAGE-WHAT⟩

```diff
⟨COVERAGE-PATCH⟩
```

```text
$ ⟨COVERAGE-COMMAND⟩
⟨COVERAGE-OUTPUT⟩
```

`coverage-floors.patch`.

## 6. Mutation floors

Coverage asks whether a line ran. Mutation testing asks whether anything would notice if it were
wrong. Stryker (`stryker.config.json`) makes hundreds of small changes to the code, one at a time: a
`<` becomes `<=`, a condition becomes `true`, a block is emptied. Each changed program is a *mutant*,
and Stryker runs the tests that reach it. If a test fails, the mutant is *killed*; if every test
still passes, it *survived*, and the suite would not notice that mistake. The score is the share
killed. `pnpm test:mutation` writes `reports/mutation/index.html`, which shows every surviving mutant
in its source.

It mutates the thirteen modules where a mistake costs most: the Realtime gateway, the server's
request helpers and validation, the four routes that write (presence, live activity, whiteboards and
content locks), Live's activity store, the quiz format, its validation and scoring, and the HTML
sanitiser. The tests it runs are listed in `vitest.config.mutation.ts`: the security tests, the
Rules' steps that reach those modules, and the property tests of section 7.

`tools/scripts/checks/mutation-floors.ts` (lifted) holds each module to its own floor, because a
total lets a strong module hide a weak one:

⟨MUTATION-TABLE⟩

The low ones are the point. The request validator, the quiz diagnosis, Live's activity store and the
presence and lock routes are almost all covered, by tests that check the answer for the cases their
authors thought of; around half of their mutants survive, which is a list, in
`reports/mutation/index.html`, of the mistakes nobody has written a test for. Rung 9 records them as
floors so they cannot get worse, rather than writing the missing tests, which would be a different
rung's work.

**Proving the mutants are really killed.** Upstream met a failure that looks like a weak suite: on
Vitest 5, Stryker's runner asked for each test by a name Vitest no longer matched, so every mutant ran
no test at all, survived, and the score read 22. It fixed the runner, which the ladder inherits
(`@stryker-mutator/vitest-runner` 10.1.1). The ladder met a cousin of it on its own first run: the
Realtime gateway scored 0, every one of its 54 covered survivors having run no test. Stryker runs the
suite in a copy of the rung, but pnpm's workspace links lead back to the original `src/`, so a test
that imports `@tutors/realtime` by name loaded the unmutated file. `vitest.config.mutation.ts` now
resolves every workspace package to the copy's own source, read from each package's `exports`, and
the gateway scores 97. `mutation-floors.ts` gained a check for it: a covered mutant that survived
having run no test is `ran-no-tests`, and fails whatever the floors say. On the run that set the
floors, all 691 killed mutants record the test that killed them and at least one test completed.

Some mutants are not judged. 304 are *static*: they change code that runs when a module loads,
which would need the whole suite rerun for each, so Stryker ignores them (`ignoreStatic`). 64
are in code no listed test reaches, and count as survivors.

**Worked failure.** Give quiz scoring a rule that no test asks about: a question with no answer
recorded counts as right for anyone who answers it.

```diff
⟨MUT-PATCH⟩
```

```text
$ ⟨MUT-COMMAND⟩
⟨MUT-OUTPUT⟩
```

`mutation-floors.patch`. Every test still passes with it, and coverage barely moves: the new lines
run in every test of scoring, because every quiz is scored. But nothing checks what they do, and two
of their mutants survive. `--partial` judges only the module this run mutated.

## 7. Fuzzing

The tests a person writes try the inputs that person thought of. `tests/fuzz/` uses fast-check to try
others: it generates inputs from a description of their shape, checks a property that must hold for
all of them, and when one fails, shrinks it to the smallest input that still fails. They run under
`vitest.config.fuzz.ts` in `pnpm check:deep`, and take part in the mutation run. The seed is fixed
(20261216) and each property has 200 runs, so a run is repeatable; `FUZZ_SEED` and `FUZZ_RUNS` choose
others, and a failure prints the seed and path that reproduce it.

- **The quiz format** (`course/rules/quiz`). Quizzes are written from generated questions, some
  well formed and some with a fault (no answer, an answer out of range, no options). The reader must
  keep exactly the well-formed ones, in order, and `tutors validate` must name exactly the ones it
  drops, with the reason. A quiz saved with Windows line endings reads as the same quiz. Any text at
  all either reads as a quiz a student can answer or as no quiz, and never throws. Scoring counts an
  answer right only when it is the correct option.
- **Notebooks.** A well-formed nbformat-4 notebook reaches `tutors.json` cell for cell.
- **The routes that write** (`api/whiteboard`, `api/live/activity`, `api/presence`). The 4 KB limit
  on a live-activity event and the 4 MiB limit on a whiteboard hold to the byte, with the boundary
  tried on both sides; an arbitrary body gets a 4xx and saves nothing, or saves the signed-in
  student's own row and no one else's.

Two of these found bugs in `src/`; see "What the checks found".

**Worked failure.** Stop reading Windows line endings as LF in the quiz parser:

```diff
⟨FUZZ-PATCH⟩
```

```text
$ ⟨FUZZ-COMMAND⟩
⟨FUZZ-OUTPUT⟩
```

`fuzzing.patch`.

## 8. The generator corpus

The golden `tutors.json` of rung 2 is one small course. Upstream keeps a corpus of real courses and
compares the generators' output for each between the base branch and a change, and every difference
must be claimed with a reason. The ladder lifts its synthetic course (`tests/generator/corpus/`):
every kind of learning object, titles in Irish and Japanese, an empty topic, a hidden one, and
folders the generator prunes. It already held a notebook and a whiteboard; the ladder adds a quiz,
one of whose questions has no answer, so all three dynamic kinds are there.
`tools/scripts/checks/generator-corpus.ts` runs both of the ladder's generators over it,
`tutors build` and `tutors website`, normalises what they write with upstream's masks (zip
timestamps, key order, the checkout's path, line endings) and compares it with the committed
snapshot, `tests/generator/snapshot/synthetic-course.json`. A page's text is stored as a list of its
lines, so a change to one line of output is one line of the snapshot's diff in review. Comparing with
a snapshot rather than the base branch needs neither git nor the network; a change you meant is
`pnpm generate:corpus-snapshot`, and the diff is read like any other.

**Worked failure.** Change one character of the site's page template:

```diff
⟨GEN-PATCH⟩
```

```text
$ node tools/scripts/checks/generator-corpus.ts
⟨GEN-OUTPUT⟩
```

`generator-corpus.patch`.

## 9. The bundle budget

`tools/scripts/checks/bundle-budget.ts`, lifted, measures what a student's browser downloads from each
app: the gzip size of every JavaScript and CSS file SvelteKit emits, in total and for the largest
JavaScript chunk. The ceilings in `reports/bundle-budgets.json` are the measured sizes plus 5%,
rounded up to the KiB:

⟨BUNDLE-TABLE⟩

**Worked failure.** Generate every card colour, in case a course wants one, as upstream once did:

```diff
⟨BUNDLE-PATCH⟩
```

```text
$ ⟨BUNDLE-COMMAND⟩
⟨BUNDLE-OUTPUT⟩
```

`bundle-budget.patch`.

## 10. The accessibility baseline

Rung 8's browser tests ask axe about the pages they visit and expect nothing. They visit the pages a
journey passes through, so a kind of page no journey visits was never asked about.
`tests/a11y/sweep.spec.ts`, its own Playwright project, visits one page of every route the reader
has, and its home page, in light, dark and high contrast, and runs axe for WCAG 2.2 A and AA. What
it finds is compared with `reports/a11y-known-violations.txt`: a new violation fails, and so does a
listed one that has gone. ⟨A11Y-RESULT⟩ It waits for each page's own content and for its animations
to finish, never for `networkidle`.

**Worked failure.** Take the accessible name off the slide viewer's full-screen button, which shows
only an icon:

```diff
⟨A11Y-PATCH⟩
```

```text
$ ⟨A11Y-COMMAND⟩
⟨A11Y-OUTPUT⟩
```

`a11y.patch`.

## What the checks found

Two bugs in `src/`, found by the property tests. Both are in code lifted from the mono-repo, and both
are recorded rather than fixed, as a test marked `.fails` and a line in
`reports/suite-health-known-findings.txt`. When either is fixed, its test starts to pass, which
fails the run until `.fails` and the line are removed.

- **A quiz's first question without its text disappears silently.** With no `title:` section, a
  first question written without its `question:` line is read as the quiz's header. The reader drops
  it and its options, and `tutors validate`, which exists to name what the reader drops, names
  nothing.
- **A notebook file that is not a notebook stops the whole build.** The builder parses an `.ipynb`
  and walks it unguarded, so a JSON `null`, `cells` that is not a list, a truncated file or an empty
  one throws, and `tutors build` fails for every page of the course, not just that notebook.
  `tutors validate` does not look inside notebooks, so nothing warns the author first.

The EARS audit found 19 requirement titles that were not one EARS sentence naming the system, and four
Rules with one side of their condition unproven (section 4). Suite health found one browser test that
waits for `networkidle`, on the sign-in page, which sends no keepalive request, so it works there; it
is listed as a known finding, and the next page to copy it will be refused.

And mutation testing found a fault in itself before it found one in the suite (section 6).

## Trying it

```bash
pnpm check                          # the quick gate, with coverage and the ratchets
pnpm check:deep                     # fuzzing, mutation and its floors, both builds, the bundle budget
pnpm test:e2e                       # the browser tests and the accessibility sweep
pnpm check:worked-failures          # every worked failure above, for real
pnpm check:worked-failures fuzzing  # just one
pnpm check:ratchets --base main     # what a branch loosened since it started
open reports/mutation/index.html    # Stryker's report: every surviving mutant, in its source
```

## Deliberately crude, and which rung fixes it

**Mutation covers thirteen modules, chosen by hand.** They are the ones rung 8's author named as
most in need: the Realtime gateway, the routes that write, the quiz format and scoring, and the
sanitiser. Upstream also runs a nightly job that mutates every library module and keeps a floor for
each; that needs a machine to run it every night, which is rung 10's.

**Static mutants are skipped.** A mutant in code that runs when a module loads, rather than when a
test calls it, needs every test rerun to judge it, and these took nearly half the run's time; Stryker
marks them ignored (`ignoreStatic`), and they count for nothing either way.

**Some suites sit out the mutation run.** The component-level steps for presence and content locks
stalled Stryker's first, instrumented run of the suite, and were left out rather than understood;
the routes they reach are still mutated, and killed, through the security and property tests. The
structural suites (the layer rules, the build) test the repository, not the mutated modules, and
are left out on purpose.

**The corpus is compared with a snapshot, not with the base branch.** Upstream generates the corpus
with the base branch's generator and the change's, and every difference must be claimed with a reason
in a reviewed file. The ladder records the output once and reviews the snapshot's diff instead, which
needs neither git nor the network, but a reviewer must read that diff rather than a list of reasons.
The two remote courses of upstream's corpus are not lifted.

**The bundle budget measures what is emitted, not what a page loads.** A lazily loaded chunk counts
the same as the one every page needs. Lighthouse, which measures a page as a browser loads it, is rung
10's, with the load tests, the container and the release checks: they need something deployed.

**axe finds what axe finds.** An automated check catches perhaps a third of accessibility problems.
The sweep proves each kind of page clears that bar in each look; it is not a test with a screen
reader, and nothing here is.

**The ratchets trust the last commit.** `pnpm check:ratchets` compares the working tree with HEAD, so
a floor lowered and committed in one step passes locally. `--base main` catches it, and a CI job
that runs it on every pull request is rung 10's.

**Worked failures are not a gate.** `pnpm check:worked-failures` builds, mutates and drives a
browser, and is run when a check changes, not on every commit.
