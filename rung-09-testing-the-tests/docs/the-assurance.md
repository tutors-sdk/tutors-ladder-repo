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
Docker, no account and no network. It now runs the suite with coverage, all but one file: the
API-surface test builds a TypeScript program per package, V8's coverage slowed it tenfold, and it
covers no product code, so it runs after, on its own (`pnpm test:packages`). `pnpm check:deep` holds what
takes longer. It gates the release, not each pull request: the release job runs it before it packs,
`release:pack` refuses without its mutation report, and the release carries what it measured
(docs/the-release.md). It needs Node and the installed packages, and no browser, Docker or network.
Run it yourself before merging a change to a mutated module, a floor or a budget, and you hear the
news at your own pull request rather than at the release.
Measured on the Windows machine that built this rung, in a clean `git archive` extraction:

| Command | Time | What took it |
|---|---:|---|
| `pnpm check` | 2 min 1 s | 1,034 tests with coverage, then the 35 package tests |
| `pnpm check`, with rung 8's release kit | 2 min 16 s | 1,337 tests with coverage, then the 37 package tests, in the working copy |
| `pnpm check:deep`, first run | 11 min 0 s | mutation 9 min 58 s (938 mutants tested); property tests 8 s; both builds |
| `pnpm check:deep`, second run | 11 min 33 s | mutation 10 min 31 s, with every mutant's result the same as the first |
| `pnpm check:deep`, with rung 8's release kit | 7 min 35 s | mutation 6 min 52 s (938 mutants tested), in the working copy rather than an extraction |
| `pnpm test:e2e` | 1 min 41 s | 122 browser tests, 51 of them the accessibility sweep |

The machine was shared with other work, and the same `pnpm check` took over seven minutes while it
was busy.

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

**Worked failure.** Lower a mutation floor:

```diff
diff --git a/reports/mutation-floors.json b/reports/mutation-floors.json
index f0dd5bb..8d7c077 100644
--- a/reports/mutation-floors.json
+++ b/reports/mutation-floors.json
@@ -8,7 +8,7 @@
     "src/apps/reader/src/routes/api/live/activity/+server.ts": 56,
     "src/apps/reader/src/routes/api/presence/+server.ts": 50,
     "src/apps/reader/src/routes/api/whiteboard/+server.ts": 99,
-    "src/course/quiz/services/quiz-score.ts": 99,
+    "src/course/quiz/services/quiz-score.ts": 90,
     "src/course/rules/quiz/content.ts": 95,
     "src/course/rules/quiz/diagnose.ts": 42,
     "src/course/rules/quiz/parser.ts": 85,
```

```text
$ node tools/scripts/checks/ratchets.ts
lowered: reports/mutation-floors.json files/src/course/quiz/services/quiz-score.ts 99 -> 90
ratchets: 1 loosened against HEAD. Floors only go up, budgets down, and known findings only shrink.
```

`ratchets.patch`. This one compares with the last commit, so it needs history; in a `git archive`
extraction the check says there is nothing to compare with, and the worked failure is skipped.

## 2. `src/` is rung 8's

A rung that is about the tests must not quietly fix the code, or its proof that the tests notice a
fault would be a proof about different code. `tests/conformance/rung-8-src.sha256` lists every file
of rung 8's `src/` at cbcc844 (the commit that carried rung 8's release kit) with the SHA-256 of its content, line endings read as LF, in the form
`sha256sum` writes. `tools/scripts/checks/src-unchanged.ts` hashes the working tree's `src/` the
same way (leaving out what a build or `pnpm install` writes) and names every file changed, missing or
added. It needs no git, so it works in a copy of rung 9 alone, and the test in
`tests/conformance/src-unchanged.test.ts` runs it in `pnpm check`. The manifest is ratcheted too:
`pnpm check:ratchets` refuses a change to it unless the new manifest lists exactly what rung 8's
`src/` holds in the same checkout, and refuses any change where rung 8 is not beside this rung. It is written again only when rung 8's `src/`
changes, from rung 8's commit (`node tools/scripts/checks/src-unchanged.ts --write --git
<commit>:rung-08-live/src`), in the same change that copies rung 8's `src/` here.

When a new check here found a bug in `src/`, the bug stayed. It is recorded as a test that states
what should happen and is expected to fail (`it.fails`), listed in the known findings, and described
under "What the checks found", below.

**Worked failure.** Change one comment:

```diff
diff --git a/src/course/quiz/services/quiz-score.ts b/src/course/quiz/services/quiz-score.ts
index 057713a..4bca2ff 100644
--- a/src/course/quiz/services/quiz-score.ts
+++ b/src/course/quiz/services/quiz-score.ts
@@ -1,6 +1,6 @@
 import type { ParsedQuiz, QuizScore } from "../types.ts";
 
-/** A student's answers: question id to the index of the option they chose. */
+/** A student's answers: question id to the index of the option they chose (rung 9). */
 export type QuizAnswers = Record<string, number>;
 
 /**
```

```text
$ node tools/scripts/checks/src-unchanged.ts
changed: src/course/quiz/services/quiz-score.ts
src/ is not rung 8's: 1 difference(s) from tests/conformance/rung-8-src.sha256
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
diff --git a/tests/unit/rules.test.ts b/tests/unit/rules.test.ts
index 02d08cb..bb39ff8 100644
--- a/tests/unit/rules.test.ts
+++ b/tests/unit/rules.test.ts
@@ -27,7 +27,7 @@ describe("V001 — the course folder has a course.md", () => {
     expect(v001(treeOf({ "topic-01/topic.md": GOOD }).tree)).toHaveLength(1);
   });
 
-  it("stays quiet when it does", () => {
+  it.skip("stays quiet when it does", () => {
     expect(v001(treeOf({ "course.md": GOOD }).tree)).toEqual([]);
   });
 });
```

```text
$ node tools/scripts/checks/suite-health.ts
suite health: 1 new violation(s). Fix them rather than adding them to reports/suite-health-known-findings.txt.
  + skip: tests/unit/rules.test.ts :: stays quiet when it does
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
diff --git a/tests/bdd/features/dynamic.feature b/tests/bdd/features/dynamic.feature
index 819580d..b01cdbe 100644
--- a/tests/bdd/features/dynamic.feature
+++ b/tests/bdd/features/dynamic.feature
@@ -91,7 +91,7 @@ Feature: Quizzes, notebooks and whiteboards
       Then what the reader saved shall hold the image's element but not its file
 
   @rule-0060 @ears-unwanted
-  Rule: If the server does not save a whiteboard, then the reader shall say the changes were not saved and keep the drawing open.
+  Rule: If the server does not save a whiteboard, then the reader says the changes were not saved and keeps the drawing open.
 
     Rationale: the drawing is not rolled back: what the student drew is still in the editor, and
     they are told to export it. A lock change is the case that rolls back (locks.feature, Rule 0036).
```

```text
$ node tools/scripts/checks/ears-audit.ts
tests/bdd/features/dynamic.feature:94: shall-count: Rule title has 0 "shall"; a requirement has exactly one.
tests/bdd/features/dynamic.feature:94: unbound-rule: No steps file binds this Rule: expected Rule("If the server does not save a whiteboard, then the reader says the changes were not saved and keeps the drawing open.", ...) in the file that loads the feature.
FAIL: 17 feature file(s), 84 Rule(s), 2 new violation(s), 6 baselined, 0 stale baseline entries.
```

`ears-audit.patch`. The steps file still names the old title, so the audit also reports the Rule as
unbound: the requirement and its proof have come apart.

## 5. Coverage floors

`pnpm check` now runs the suite with V8 coverage over every source file in `src/`, including files
no test imports, which then count as zero rather than being invisible. Vitest fails the run when a
package falls below its floor in `reports/coverage-floors.json`, and
`tools/scripts/checks/coverage-floors.ts` (lifted) fails when one has risen past its stale margin.

The floors, in per cent, with each package named by its folder under `src/`:

| Scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Everything in `src/` | 81 | 76 | 77 | 81 |
| `apps/cli` | 96 | 92 | 86 | 96 |
| `apps/live` | 51 | 82 | 74 | 51 |
| `apps/reader` | 66 | 71 | 79 | 66 |
| `course/generator` | 88 | 87 | 89 | 88 |
| `course/model` | 80 | 78 | 81 | 80 |
| `course/quiz` | 99 | 82 | 99 | 99 |
| `course/rules` | 96 | 85 | 94 | 96 |
| `course/types` | 99 | 99 | 99 | 99 |
| `platform/i18n` | 99 | 82 | 99 | 99 |
| `platform/identity` | 99 | 99 | 99 | 99 |
| `platform/logger` | 52 | 47 | 45 | 52 |
| `platform/privacy` | 99 | 99 | 99 | 99 |
| `platform/rbac` | 77 | 90 | 69 | 77 |
| `platform/runes` | 99 | 99 | 83 | 99 |
| `platform/runtime` | 68 | 39 | 74 | 68 |
| `services/community` | 82 | 73 | 76 | 82 |
| `services/community/realtime` | 97 | 93 | 85 | 97 |
| `services/community/realtime-supabase` | 61 | 99 | 59 | 61 |
| `services/course` | 80 | 76 | 78 | 80 |
| `services/data` | 91 | 94 | 68 | 91 |
| `services/identity/connect` | 51 | 46 | 40 | 51 |
| `services/identity/sveltekit` | 76 | 77 | 99 | 76 |
| `ui/accessibility` | 36 | 49 | 15 | 36 |
| `ui/components` | 68 | 75 | 82 | 68 |
| `ui/navigation` | 77 | 78 | 79 | 77 |
| `ui/primitives` | 78 | 73 | 70 | 78 |
| `ui/themes` | 92 | 81 | 82 | 92 |

Each is the measured figure rounded down, less a point; the suite as a whole measured 82.07% of
statements, 77.81% of branches and 78.49% of functions. The release kit, carried up from rung 8,
moved six scopes far enough to make their floors stale, and they were raised by the same rule:
`apps/cli` most of all, because `tests/unit/cli.test.ts` runs the command in the test's own process,
where coverage can see it. The suite then measured 82.62%, 78.13% and 78.69%. `app-config` is plain JavaScript that
Vitest does not instrument, and has no floor.

Coverage says a line ran, not that anything looked at what it did. That is the next section's
question. A floor here only says that tested code has not become untested.

**Worked failure.** Delete the unit tests of the course rules, which `tutors validate` applies:

```diff
diff --git a/tests/unit/rules.test.ts b/tests/unit/rules.test.ts
deleted file mode 100644
index …
--- a/tests/unit/rules.test.ts
+++ /dev/null
@@ -1,196 +0,0 @@
… all 196 lines of the file …
```

```text
$ pnpm test:coverage
 Test Files  41 passed (41)
      Tests  1306 passed (1306)
ERROR: Coverage for lines (90.59%) does not meet "src/course/rules/**" threshold (96%)
ERROR: Coverage for functions (87.09%) does not meet "src/course/rules/**" threshold (94%)
ERROR: Coverage for statements (90.59%) does not meet "src/course/rules/**" threshold (96%)
ERROR: Coverage for branches (80%) does not meet "src/course/rules/**" threshold (85%)
```

`coverage-floors.patch`. Every remaining test passes; the rules are still exercised by the BDD
steps and the generator, so the total barely moves. The package's own floor is what notices.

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

| Module (under `src/`) | Killed | Survived | No test reaches | Score | Floor |
|---|---:|---:|---:|---:|---:|
| `services/community/realtime/src/index.ts` (the Realtime gateway) | 158 | 3 | 2 | 96.93 | 95 |
| `apps/reader/src/lib/server/api/http.ts` | 41 | 6 | 1 | 85.42 | 84 |
| `apps/reader/src/lib/server/api/validate.ts` | 32 | 35 | 5 | 44.44 | 43 |
| `apps/reader/src/routes/api/presence/+server.ts` | 14 | 12 | 1 | 51.85 | 50 |
| `apps/reader/src/routes/api/live/activity/+server.ts` | 11 | 7 | 1 | 57.89 | 56 |
| `apps/reader/src/routes/api/whiteboard/+server.ts` | 26 | 0 | 0 | 100.00 | 99 |
| `apps/reader/src/routes/api/courses/[courseid]/locks/+server.ts` | 8 | 3 | 6 | 47.06 | 46 |
| `services/community/src/services/live-activity.server.ts` | 77 | 45 | 29 | 50.99 | 49 |
| `course/rules/quiz/parser.ts` | 209 | 29 | 5 | 86.01 | 85 |
| `course/rules/quiz/diagnose.ts` | 34 | 38 | 6 | 43.59 | 42 |
| `course/rules/quiz/content.ts` | 30 | 1 | 0 | 96.77 | 95 |
| `course/quiz/services/quiz-score.ts` | 18 | 0 | 0 | 100.00 | 99 |
| `ui/primitives/src/utils/sanitize.ts` | 33 | 3 | 8 | 75.00 | 74 |

Each floor is the measured score rounded down, less a point. A score three points above its floor
fails until the floor is raised.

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
diff --git a/src/course/quiz/services/quiz-score.ts b/src/course/quiz/services/quiz-score.ts
index 057713a..a71b57d 100644
--- a/src/course/quiz/services/quiz-score.ts
+++ b/src/course/quiz/services/quiz-score.ts
@@ -9,7 +9,10 @@ export type QuizAnswers = Record<string, number>;
  */
 export function scoreQuiz(quiz: ParsedQuiz, answers: QuizAnswers): QuizScore {
   const total = quiz.questions.length;
-  const correct = quiz.questions.filter((question) => answers[question.id] === question.correctIndex).length;
+  const marked = quiz.questions.filter((question) => answers[question.id] === question.correctIndex).length;
+  // A question with no answer recorded counts as right for anyone who answered it.
+  const unmarked = quiz.questions.filter((question) => question.correctIndex < 0 && answers[question.id] !== undefined).length;
+  const correct = marked + unmarked;
   return {
     correct,
     total,
```

```text
$ npx stryker run --mutate src/course/quiz/services/quiz-score.ts && node tools/scripts/checks/mutation-floors.ts --partial
…
 quiz-score.ts |  93.10 |  100.00 |       27 |         0 |          0 |        2 |        0 |
…
   93.10%  src/course/quiz/services/quiz-score.ts
below-floor: src/course/quiz/services/quiz-score.ts 93.1% < floor 99%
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
diff --git a/src/course/rules/quiz/parser.ts b/src/course/rules/quiz/parser.ts
index 4bb6cc7..7ec6f1e 100644
--- a/src/course/rules/quiz/parser.ts
+++ b/src/course/rules/quiz/parser.ts
@@ -31,7 +31,7 @@ import type { ParsedQuiz, QuestionType, QuizQuestion } from "./types.ts";
  */
 export function parseQuizMarkdown(source: string): ParsedQuiz | null {
   // A file saved on Windows ends lines with \r\n; read it as \n so `---` still separates sections.
-  const sections = splitSections(source.replace(/\r\n?/g, "\n"))
+  const sections = splitSections(source)
     .map((s) => s.trim())
     .filter(Boolean);
   if (sections.length === 0) return null;
```

```text
$ pnpm test:fuzz
 FAIL  tests/fuzz/quiz.fuzz.test.ts > the quiz format (fuzzed) > reads a quiz saved with Windows line endings as the same quiz
Error: Property failed after 1 tests
{ seed: 20261216, path: "0:0:0:0:0:0:0:0:0:0:0:0:0", endOnFailure: true }
Counterexample: [{"title":null,"timeLimit":null,"questions":[{"type":"multiple-choice","text":"AA","options":["a?","a0"],"correct":0,"fault":"none"}]}]
Shrunk 12 time(s)
…
Caused by: AssertionError: expected null to deeply equal { title: null, timeLimit: null, …(1) }
…
      Tests  1 failed | 14 passed (15)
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
diff --git a/src/course/generator/site/vento-templates.ts b/src/course/generator/site/vento-templates.ts
index d6577dc..756a0d8 100644
--- a/src/course/generator/site/vento-templates.ts
+++ b/src/course/generator/site/vento-templates.ts
@@ -29,5 +29,5 @@ export const ventoTemplates: Readonly<Record<string, string>> = {
   "components/navigators/support/Toc.vto": "{{ import { loContext } from \"/components/navigators/LoContext.vto\" }}\n{{ import { icon } from \"/components/iconography/Icon.vto\" }}\n\n{{ export function loReference (fromlo, lo, indent) }}\n  <div class=\"flex py-1 ml-{{indent}}\">\n    <a href=\"{{ fromlo, lo |> tocLink }}\" class=\"flex\">\n      {{ icon(lo?.type, 30, \"\", \"\") }}\n      <span class=\"mb-1 ml-2\"> {{ lo?.title }} </span>\n    </a> \n    {{ if lo.video && lo.type != \"panelvideo\"}}\n      <a class=\"flex pl-4\" href=\"{{ lo |> generateVideoLink }}\" target=\"_blank\">\n        {{ icon(\"video\", 24, \"\", \"\") }}\n      </a>\n    {{/if}} \n  </div>\n{{ /export }}\n\n{{ export function toc (lo) }}\n  <el-dialog>\n    <dialog id=\"tocdrawer\" aria-labelledby=\"drawer-title\" class=\"fixed inset-0 size-auto max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-transparent\">\n        <div tabindex=\"0\" class=\"absolute inset-0 pl-10 focus:outline-none sm:pl-16\">\n        <el-dialog-panel class=\"ml-auto block size-full max-w-md transform transition duration-500 ease-in-out data-closed:translate-x-full sm:duration-700\">\n            <div class=\"relative flex h-full flex-col overflow-y-auto bg-white py-6 shadow-xl dark:bg-gray-800 dark:after:absolute dark:after:inset-y-0 dark:after:left-0 dark:after:w-px dark:after:bg-white/10\">\n            <div class=\"px-4 sm:px-6\">\n                <div class=\"flex items-start justify-between\">\n                <h2 id=\"drawer-title\" class=\"text-base font-semibold text-gray-900 dark:text-white\">Course Contents</h2>\n                <div class=\"ml-3 flex h-7 items-center\">\n                    <button type=\"button\" command=\"close\" commandfor=\"tocdrawer\" class=\"relative rounded-md text-gray-400 hover:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:hover:text-white dark:focus-visible:outline-indigo-500\">\n                    <span class=\"absolute -inset-2.5\"></span>\n                    <span class=\"sr-only\">Close panel</span>\n                    <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" data-slot=\"icon\" aria-hidden=\"true\" class=\"size-6\">\n                        <path d=\"M6 18 18 6M6 6l12 12\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />\n                    </svg>\n                    </button>\n                </div>\n                </div>\n            </div>\n            <div class=\"relative mt-6 flex-1 px-4 sm:px-6\">\n              {{ for topic of lo.parentCourse.toc }}\n                {{ loReference(lo,topic, 0) }}\n                  {{ for loref of topic?.toc }}\n                   {{ loReference(lo, loref, 4) }}\n                   {{ for loref2 of loref?.toc }}\n                     {{ loReference(lo, loref2, 8) }}\n                     {{ for loref3 of loref2?.toc }}\n                       {{ loReference(lo, loref3, 12) }}\n                    {{/for}}\n                  {{/for}}\n                {{/for}}   \n              {{ /for }}\n            </div>\n            </div>\n        </el-dialog-panel>\n        </div>\n    </dialog>\n  </el-dialog>\n{{ /export }}",
   "components/navigators/support/TocButton.vto": " {{ import { icon } from \"/components/iconography/Icon.vto\"}}\n\n{{ export function tocButton }}\n   <button command=\"show-modal\" commandfor=\"tocdrawer\" class=\"ml-auto rounded-md bg-gray-950/5 px-2.5 py-1.5 hover:bg-gray-950/10 dark:bg-white/10 dark:inset-ring dark:inset-ring-white/5 dark:hover:bg-white/20\">\n    {{ icon(\"toc\", 20, \"\", \"Open Table of Contents ...\", true) }} \n  </button> \n{{ /export }}",
   "components/navigators/support/Walls.vto": "{{ import { icon } from \"/components/iconography/Icon.vto\"}}\n\n{{ export function walls(lo) }}\n  <div class=\"hidden xl:block p-3 flex-wrap lg:flex-none shadow-lg bg-[rgb(225,239,240)] text-neutral-content rounded-box nav-corner horizontal h-12\">\n    {{ for wall of lo.parentCourse.walls }}\n      {{ set type = wall[0].type }}\n      {{ set path = lo |> wallLink }}\n      {{ icon(type, 20, path + type + \".html\", \"All \" + type + \"'s in module\") }}\n    {{ /for }}\n  </div>\n{{ /export }}\n",
-  "layouts/main.vto": "<!DOCTYPE html>\n<html>\n  <head>\n    <meta charset=\"UTF-8\" />\n    <link rel=\"icon\" href=\"/favicon.ico\" />\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n    <title>Tutors</title>\n    <link rel=\"stylesheet\" href=\"/global.css\" />\n    <link rel=\"preconnect\" href=\"https://fonts.googleapis.com\" />\n    <link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin />\n    <link href=\"https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap\" rel=\"stylesheet\" />\n    <link href=\"https://cdn.jsdelivr.net/npm/daisyui@5\" rel=\"stylesheet\" type=\"text/css\" />\n    <script src=\"https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4\"></script>\n    <link rel=\"stylesheet\" href=\"https://unpkg.com/@tailwindcss/typography@0.4.1/dist/typography.min.css\" />\n    \n    <link href=\"https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/base16/chalk.min.css\" rel=\"stylesheet\" />\n    <script src=\"https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js\"></script>\n\n    <link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/@vime/core@^4/themes/default.css\" />\n    <link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/@vime/core@^4/themes/light.css\" />\n    <link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/katex@0.18.1/dist/katex.min.css\" />\n    <script type=\"module\" src=\"https://cdn.jsdelivr.net/npm/@vime/core@^4/dist/vime/vime.esm.js\"></script>\n    <script src=\"https://cdn.jsdelivr.net/npm/@tailwindplus/elements@1\" type=\"module\"></script>\n  </head>\n\n  <body>\n    <div class=\"flex h-screen flex-col\" data-theme=\"light\">\n    {{ content }}\n    </div>\n    <script src=\"https://code.iconify.design/2/2.1.2/iconify.min.js\"></script>\n\n  </body>\n</html>\n",
+  "layouts/main.vto": "<!DOCTYPE html>\n<html>\n  <head>\n    <meta charset=\"UTF-8\" />\n    <link rel=\"icon\" href=\"/favicon.ico\" />\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n    <title>Tutors!</title>\n    <link rel=\"stylesheet\" href=\"/global.css\" />\n    <link rel=\"preconnect\" href=\"https://fonts.googleapis.com\" />\n    <link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin />\n    <link href=\"https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap\" rel=\"stylesheet\" />\n    <link href=\"https://cdn.jsdelivr.net/npm/daisyui@5\" rel=\"stylesheet\" type=\"text/css\" />\n    <script src=\"https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4\"></script>\n    <link rel=\"stylesheet\" href=\"https://unpkg.com/@tailwindcss/typography@0.4.1/dist/typography.min.css\" />\n    \n    <link href=\"https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/base16/chalk.min.css\" rel=\"stylesheet\" />\n    <script src=\"https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js\"></script>\n\n    <link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/@vime/core@^4/themes/default.css\" />\n    <link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/@vime/core@^4/themes/light.css\" />\n    <link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/katex@0.18.1/dist/katex.min.css\" />\n    <script type=\"module\" src=\"https://cdn.jsdelivr.net/npm/@vime/core@^4/dist/vime/vime.esm.js\"></script>\n    <script src=\"https://cdn.jsdelivr.net/npm/@tailwindplus/elements@1\" type=\"module\"></script>\n  </head>\n\n  <body>\n    <div class=\"flex h-screen flex-col\" data-theme=\"light\">\n    {{ content }}\n    </div>\n    <script src=\"https://code.iconify.design/2/2.1.2/iconify.min.js\"></script>\n\n  </body>\n</html>\n",
 };
```

```text
$ node tools/scripts/checks/generator-corpus.ts
synthetic-course/website: archive.html (changed) line 8 -> line 8: "<title>Tutors!</title>"
synthetic-course/website: github.html (changed) line 8 -> line 8: "<title>Tutors!</title>"
synthetic-course/website: index.html (changed) line 8 -> line 8: "<title>Tutors!</title>"
… 28 more lines, one for each page …
generator corpus: 31 difference(s) from the snapshot. If you meant them, --write and review the diff.
```

`generator-corpus.patch`.

## 9. The bundle budget

`tools/scripts/checks/bundle-budget.ts`, lifted, measures what a student's browser downloads from each
app: the gzip size of every JavaScript and CSS file SvelteKit emits, in total and for the largest
JavaScript chunk. The ceilings in `reports/bundle-budgets.json` are the measured sizes plus 5%,
rounded up to the KiB:

| App | What | Measured | Ceiling |
|---|---|---:|---:|
| reader | all JavaScript | 3792.1 KiB | 3982 KiB |
| reader | all CSS | 40.0 KiB | 43 KiB |
| reader | largest JavaScript chunk | 1134.6 KiB | 1192 KiB |
| live | all JavaScript | 973.2 KiB | 1022 KiB |
| live | all CSS | 35.1 KiB | 37 KiB |
| live | largest JavaScript chunk | 328.4 KiB | 345 KiB |

The sizes are gzipped, as a browser downloads them.

**Worked failure.** Generate every card colour, in case a course wants one, as upstream once did:

```diff
diff --git a/src/apps/reader/src/app.css b/src/apps/reader/src/app.css
index 32d4f65..ebce96c 100644
--- a/src/apps/reader/src/app.css
+++ b/src/apps/reader/src/app.css
@@ -30,6 +30,8 @@
 @source "../../../ui/components/src/**/*.{svelte,ts}";
 @source "../../../ui/themes/src/**/*.ts";
 @source "../../../services/course/src/**/*.ts";
+/* Every card colour, so a course can choose any of them. */
+@source inline("{hover:,}{bg,text,border}-{red,orange,amber,yellow,lime,green,emerald,teal,cyan,sky,blue,indigo,violet,purple,fuchsia,pink,rose}-{50,{100..900..100},950}");
 
 @custom-variant dark (&:where(.dark, .dark *));
```

```text
$ pnpm build:reader && pnpm check:bundle
…
reader     js  3792.1 KB  css   49.2 KB  largest 1134.6 KB _app/immutable/chunks/3WLQVMNZ.js
live       js   973.2 KB  css   35.1 KB  largest  328.4 KB _app/immutable/chunks/D-wknmAI.js
over-budget: reader: total CSS 49.2 KB gzip > 43.0 KB
```

`bundle-budget.patch`. The JavaScript is byte for byte what it was; only the stylesheet grew, by
nine kilobytes compressed. (The check's KB are 1,024 bytes.)

## 10. The accessibility baseline

Rung 8's browser tests ask axe about the pages they visit and expect nothing. They visit the pages a
journey passes through, so a kind of page no journey visits was never asked about.
`tests/a11y/sweep.spec.ts`, its own Playwright project, visits one page of every route the reader
has, and its home page, in light, dark and high contrast, and runs axe for WCAG 2.2 A and AA. What
it finds is compared with `reports/a11y-known-violations.txt`: a new violation fails, and so does a
listed one that has gone. On rung 8's pages it finds nothing, in any of the three looks, so the list is empty and stays so. It waits for each page's own content and for its animations
to finish, never for `networkidle`.

**Worked failure.** Take the accessible name off the slide viewer's full-screen button, which shows
only an icon:

```diff
diff --git a/src/ui/components/src/content/talk/TalkMarp.svelte b/src/ui/components/src/content/talk/TalkMarp.svelte
index 6a8dc51..01aeb17 100644
--- a/src/ui/components/src/content/talk/TalkMarp.svelte
+++ b/src/ui/components/src/content/talk/TalkMarp.svelte
@@ -93,7 +93,7 @@
       <button class="ui-button" disabled={slideIndex >= totalSlides - 1 || loading} onclick={nextSlide} aria-label={t("content.slideForward")}>
         <Icon type="right" tip={t("content.slideForward")} />
       </button>
-      <button class="ui-button" onclick={toggleFullscreen} aria-label={fullscreen ? "Exit fullscreen" : t("content.slideFullScreen")}>
+      <button class="ui-button" onclick={toggleFullscreen}>
         <Icon icon={fullscreen ? "lucide:minimize" : "lucide:maximize"} />
       </button>
     </div>
```

```text
$ npx playwright test --project a11y -g "talk page in light"
  ok 1 [a11y] › tests\a11y\sweep.spec.ts:73:5 › axe on the panel talk page in light matches the baseline (884ms)
  x  2 [a11y] › tests\a11y\sweep.spec.ts:73:5 › axe on the talk page in light matches the baseline (869ms)

  1) [a11y] › tests\a11y\sweep.spec.ts:73:5 › axe on the talk page in light matches the baseline ───

    Error: a new violation (fix it) or a listed one axe no longer finds (delete its line)
    …
      Object {
    -   "new": Array [],
    +   "new": Array [
    +     "button-name: talk (light)",
    +   ],
        "stale": Array [],
      }
    …
  1 failed
  1 passed (2.9m)
```

`a11y.patch`. The filter also matches the panel talk's page, which passes. The output is from Windows, hence the
backslashes. Most of the 2.9 minutes is the builds the browser tests need.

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
10's, with the load tests, the container, and the mono-repo's release harness, which starts the
deployed release against a migrated database in containers: they need something deployed.

**axe finds what axe finds.** An automated check catches perhaps a third of accessibility problems.
The sweep proves each kind of page clears that bar in each look; it is not a test with a screen
reader, and nothing here is.

**The ratchets trust the last commit.** `pnpm check:ratchets` compares the working tree with HEAD, so
a floor lowered and committed in one step passes locally. `--base main` catches it, and a CI job
that runs it on every pull request is rung 10's. What the ratchets miss between commits the release
catches: `release:check` compares every floor with the one the last release was made with
(docs/the-release.md).

**Worked failures are not a gate.** `pnpm check:worked-failures` builds, mutates and drives a
browser, and is run when a check changes, not on every commit.
