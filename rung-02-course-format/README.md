# Rung 2 — The format is the product

On rung 1 the course existed for about forty milliseconds and then became HTML. Nobody outside
the process ever saw it, so its shape was nobody's business but ours.

Rung 2 lets it out.

```
tutors website    a folder → a site          (rung 1, unchanged)
tutors build      a folder → tutors.json     the course leaves the process
tutors validate   a folder → findings        the course is checked, not rendered
```

Those two new commands arrive together, and that is the whole idea of this rung. The moment
the course becomes a file, something you did not write depends on its shape — and the moment
that is true, you need a way to say whether a given folder will produce a sound one. **A
published contract with no checker is a promise with no way to tell it has been broken.**

## Start here

```bash
pnpm install

cd tests/fixtures/demo-course
node ../../../src/apps/cli/main.ts build        # writes json/tutors.json
node ../../../src/apps/cli/main.ts validate .   # "Everything checks out."
```

Then break it on purpose, which is the faster way to understand a linter:

```bash
mv unit-1/talk-1/talk.pdf unit-1/talk-1/talk.pdf.bak
node ../../../src/apps/cli/main.ts validate .
#   error V004 unit-1/talk-1: This talk has no slides. Add the PDF, or a Marp deck beside the .md.
#   1 error, 0 warnings. Fix the errors before publishing.
```

Now run `tutors website` on the same folder. It builds, exits 0, and gives you a talk card
pointing at a slide deck that is not there. **That gap is the reason this rung exists.**

There are VS Code launch configurations for all of this in `.vscode/launch.json` at the
repository root.

## What changed since rung 1

```
src/
  apps/cli/           three commands + composition root
  course/
    model/            what a course IS              1,528 lines   (rung 1)
    types/          ← what tutors.json IS             ~190 lines
    rules/          ← what a good course IS           ~430 lines
    generator/
      authoring/      markdown folder → Course          843 lines   (rung 1)
      site/           Course → website                  529 lines   (rung 1)
tools/        ← generate-schema.ts, generate-golden.ts
tests/
  unit/ bdd/ fixtures/
  contract/   ← the schema drift gate and the golden file
  support/    ← course builders, so a rule test is four lines
docs/
  the-format.md    (rung 1)
  the-contract.md ← tutors.json, the schema, the golden file
```

`course/` gains `types/` and `rules/` alongside the existing `model/` and `generator/` areas.
The types define the published JSON contract; the rules judge a course folder; the generator
parses folders and renders sites. These concerns share the `course/` namespace while keeping
their dependency direction explicit.

The architecture, with its diagrams and the decisions behind it, is in [docs/architecture.md](docs/architecture.md).

### A gate changed its name, deliberately

Rung 1's architecture rule was `course-model-imports-nothing`. Rung 2 adds the types and rules
areas, with explicit rules for their dependencies on the model and each other.

That is a weakening. It is in a commit, with the reason written above the rule in
`.dependency-cruiser.cjs`. Weakening a gate deliberately and in the open is ordinary
engineering; weakening one quietly because it went red is how a codebase stops having an
architecture.

Two rules were added in the same commit:

| | |
|---|---|
| **`course-rules-knows-no-generator`** | the validator may not import the course generator. See below — this is the interesting one. |
| **`course-types-import-nothing`** | the contract package remains plain data and does not inherit runtime dependencies. |

## Why the validator does not call the generator

This is the question everybody asks, and the answer is the best thing on this rung.

```
tutors build      course/generator → course/types  the folder, serialised
tutors validate   course/rules                    the folder, judged
```

The most useful thing a checker can tell an author is **"this folder is not in your course"**.
A folder whose name begins with no learning-object kind gets dropped, along with everything
inside it, and nothing in the built site will ever tell them why their week's work vanished.

By the time `parseCourse` has returned, the evidence is gone. So `course/rules/tree.ts` builds
its own tree — every folder, typed using the shared course model vocabulary, nothing pruned — and
dependency-cruiser stops the two quietly growing into each other.

They share exactly one thing on purpose: the kind list comes from `course/model`, so the
validator types a folder *exactly* as the generator does. That is the part that must never
drift, and sharing it is how.

## Eight rules, with their real ids

`src/course/rules/finding.ts` carries eight of the twenty-two in
`packages/jsr/course-rules`: the ones a course folder alone can break, with no quiz, Marp deck
or Mermaid diagram involved. The ids and severities are the real ones, so what you learn here
transfers.

| | | |
|---|---|---|
| `V001` | error | The course folder has a course.md |
| `V002` | error | Every folder that holds course material has a name that starts with a learning-object kind |
| `V003` | error | Every unit, side and topic has a descriptor .md |
| `V004` | error | Talks, notes and labs hold the files their kind needs |
| `V005` | error | Web and GitHub links hold a URL or repository in their link file |
| `V007` | warn | Folder names are lower-case ASCII with no spaces |
| `V008` | warn | Every card's .md has a title on its first line |
| `V012` | info | A unit, side or topic holds something |

Three conventions here are load-bearing, and all three carry up the ladder:

- **Ids are permanent.** `V002` means the same thing for ever. Docs cite it, CI quotes it, an
  author searches for it. Wording may improve; the id may not change, and a deleted id is
  never reused — the same discipline the requirement ids in `tests/bdd/` are under.
- **Severity belongs to the rule, not the caller.** `tutors validate` exits non-zero on errors
  alone, so a course full of warnings still ships. A linter an author cannot ignore is a
  linter an author turns off. `--strict` is there for the day they are ready.
- **Messages are written for a lecturer.** "Nothing in this folder will appear in your course"
  — not "unknown LO type". There is a test that fails if a rule summary uses developer
  vocabulary.

The rules are pure functions over a tree. None reads the disk, writes anything, or knows what
a report looks like — which is why `report.ts` can add a format without touching a check, and
why the real `course-rules` runs the same twenty-two rules in a CLI, in CI as SARIF, and in a
browser with no file system at all.

## Quality: two new kinds of gate

```bash
pnpm check        # types, architecture, tests — 82 of them
```

Rung 1 had three gates. Rung 2 adds two of a different sort: both check that **two things
which must agree still agree.**

**The drift gate.** `tutors-json.schema.json` is generated from `tutors-json.ts` and
committed. The contract has to exist twice — as TypeScript, so this program is type-safe
against it, and as plain JSON Schema, so a tool in another language can read it without
parsing TypeScript. Two hand-written copies of one truth is a bug with a date on it, so one is
generated, the generated one is committed so it shows up in review, and a test fails the
moment they disagree.

> Generate · commit · gate. The real repository applies the same three steps to its JSON
> schema, its api-surface reports and its Vento templates.

**The golden file.** `tests/contract/golden/minimal-course.json` is what this generator writes
for that course today. Its only job is to make a change in the generator's output *visible in
review*. A commit that changes it and does not say why is a commit worth asking about.

Both gates are falsifiable, which you should check rather than believe: edit a character in
the schema JSON, or a title in the golden file, and run `pnpm test:contract`.

Note the failure messages. One says `tutors-json.schema.json is stale — run
pnpm generate:schema`. The other says `the generator's output changed — if that is intended,
run pnpm generate:golden and read the diff`. **A gate whose failure does not say what to do
next is a gate someone eventually deletes.**

## Requirements you can read

Seven more, continuing rung 1's numbering, as the titles of the tests that prove them:

```
0007  When the target folder holds a valid course, tutors shall write tutors.json
      to json/ and exit zero.
0009  When tutors writes tutors.json, tutors shall write the course as it stands
      before any reader decorates it.
0011  When a course breaks only rules whose severity is warning or information,
      tutors shall report them and exit zero.
```

Ids never restart. 0001–0006 still mean on this rung what they meant on rung 1, so a reader
climbing the ladder can follow one requirement from the rung that introduced it to the rung
that complicates it.

Requirement **0009** is the one to read. It asserts an *absence* — that the file carries no
field `decorateCourseTree` would add — and an absence is the one kind of bug a test has to go
looking for. `docs/the-contract.md` explains why that missing line matters more than any line
that is actually there.

Still no `.feature` file and no EARS audit: nothing on this rung binds a requirement to its
test or lints the sentences, so a second document would drift the week it was written. Rung 3
earns the runner.

## Learn

`learn/` is a very small Tutors course about this rung: what it adds and why, a reading order,
and the ideas behind it (data contracts and schemas, golden files, semantic versioning as a
promise). `pnpm learn` validates it and builds it with this rung's own `tutors` into
`learn/json/` and `learn/html/`, which git ignores; `tests/bdd/learn.test.ts` holds that it does.

## Exercises

1. **Break the contract.** Add a field to a learning object in
   `src/course/generator/authoring/course-builder.ts`. Run `pnpm test:contract`. Two gates fail, and they
   tell you two different things. Then fix it the right way: declare the field in
   `tutors-json.ts`, regenerate both artefacts, read the diffs.
2. **Write a rule.** `V010` in the real catalogue warns when topics side by side are not
   numbered in sequence. About fifteen lines in `checks.ts`, an entry in the catalogue, and a
   pair of tests. The pair is the point — a rule tested only against good courses would pass
   if it returned nothing at all.
3. **Make the validator lie.** Delete the kind-list import from `rules/tree.ts` and hard-code
   the kinds. Everything still passes. Now add a learning-object type to `course/model` and
   watch which half notices. This is what "share the thing that must not drift" defends
   against.
4. **Add a report format.** SARIF, so GitHub code scanning puts each finding on a pull
   request's Files tab. You should not have to touch a single rule.

## Release it

As on rung 1, the rung has one version in `package.json`, a `CHANGELOG.md`, and scripts to check
and pack a release. What is new is that the version is checked against the contract:

```bash
pnpm release:check    # pnpm check, then the rung-1 checks, then: is the bump big enough?
pnpm release:pack     # the demo site, tutors-json.schema.json, release notes and SHA256SUMS
pnpm release:record   # after a release, on its tag: write reports/released/ and commit it
```

`release:check` compares the schema, the shape of the golden `tutors.json` and the rule codes
with `reports/released/`, the record of the last release, and refuses a version whose bump is
smaller than the difference. Removing a field needs a major release; adding an optional one
needs a minor. The table, and how a release is made, are in
[docs/the-release.md](docs/the-release.md).

**Exercise.** On a branch, run `pnpm release:record`, then remove `summary` from `loBase` in
`src/course/types/tutors-json.ts` and run `pnpm generate:schema`. Set the version to 1.0.1, give
the changelog a 1.0.1 section, and run `node tools/release/check.ts`. Read what it refuses, and
why. Which number would it accept? Now put `summary` back and make V007 an error instead: what
does that cost, and who does it break? Discard the branch when you are done.

## What is still not here

| Missing | Because |
|---|---|
| anything that *reads* tutors.json | the point of rung 2 is that there could now be something. Rung 4 is that something |
| `quiz`, `notebook`, `whiteboard` | each still needs a marker, a kernel, somewhere to keep the drawing — and the contract declines to claim it can carry them |
| a workspace, one package per folder | `validate` imports the whole program to reach eight pure functions. Rung 3 |
| `--fix` | the real validator applies the rename it suggests. `suggestedName` is already in the finding; nothing acts on it yet |
| the other fourteen rules | they need a quiz parser, a Marp parser and a Mermaid renderer |
