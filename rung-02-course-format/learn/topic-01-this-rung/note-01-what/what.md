---
icon:
  type: mdi:file-tree
  color: 00979b
---

# What rung 2 adds

Two commands, a published contract for the file one of them writes, and eight rules for the other.

## Two commands

Rung 1 had one command. Rung 2 has three:

```
tutors website    a folder → a site          (rung 1, unchanged)
tutors build      a folder → tutors.json     the course leaves the process
tutors validate   a folder → findings        the course is checked, not rendered
```

`tutors build` writes the course to `json/tutors.json`, with the files the course refers to copied beside it. `tutors validate` reads the course folder and prints findings: what is wrong, which folder is at fault, and what to do. It exits non-zero on errors only, so a course with warnings still ships; `--strict` makes warnings fail too, and `--format json` writes the findings as a JSON array for another program to read.

Both commands are in `src/apps/cli/main.ts`, and the work they do is in `src/apps/cli/tutors.ts`, the composition root.

## Three new areas

```
src/course/types/   what tutors.json IS
src/course/rules/   what a good course IS
tools/              generate-schema.ts, generate-golden.ts
```

**`src/course/types/`** holds `tutors-json.ts`, which declares the TypeScript types for `tutors.json` and the JSON Schema for it side by side. `tutors-json.schema.json` is generated from it and committed. The schema is strict about the fields the generator writes and open about the author's own front matter and `properties.yaml`. It lists the twelve simple kinds this rung's generator can write, and deliberately leaves out `quiz`, `notebook` and `whiteboard`.

**`src/course/rules/`** holds the validator. `tree.ts` builds its own tree of the course folder, nothing pruned. `checks.ts` holds eight rules as pure functions over that tree. `finding.ts` holds the catalogue, and `report.ts` turns findings into text or JSON. The eight rules carry their real ids from the full Tutors catalogue: `V001` to `V005` are errors; `V007` and `V008` are warnings; `V012` is information.

**`tools/`** is new on this rung. A tool is something a developer runs by hand to produce a file the project then commits. `pnpm generate:schema` writes the schema; `pnpm generate:golden` writes the golden file.

## Two new kinds of test

`tests/contract/schema.test.ts` holds two gates that check two things still agree:

- **The drift gate**: the committed `tutors-json.schema.json` must be exactly what `tutors-json.ts` would generate.
- **The golden file**: `tests/contract/golden/minimal-course.json` must be exactly what `tutors build` writes for the fixture `tests/fixtures/minimal-course/` today.

The requirement tests in `tests/bdd/build.test.ts` and `tests/bdd/validate.test.ts` carry requirements 0007 to 0013, numbered on from rung 1's 0001 to 0006. Requirement 0008 checks that what `tutors build` writes for both fixture courses conforms to the schema, using Ajv.

## Two new architecture rules

`.dependency-cruiser.cjs` gains `course-rules-knows-no-generator` (the validator may not import the generator) and `course-types-import-nothing` (the contract is plain data, apart from the one shared list of kinds). `tools/` is now checked too.

## What has not changed

`src/course/model/` and `src/course/generator/` are rung 1's code. `tutors website` behaves as it did. Rung 2 adds beside the pipeline; it does not change it.
