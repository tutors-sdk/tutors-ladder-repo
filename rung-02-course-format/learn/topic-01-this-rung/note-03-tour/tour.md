---
icon:
  type: mdi:map-marker-path
  color: 00979b
---

# A guided tour

A reading order through the code, and the commands that let you watch each part work.

## Run it first

From the rung folder, `rung-02-course-format/`:

```bash
pnpm install

cd tests/fixtures/demo-course
node ../../../src/apps/cli/main.ts build        # writes json/tutors.json
node ../../../src/apps/cli/main.ts validate .   # "Everything checks out."
```

Then break it on purpose:

```bash
mv unit-1/talk-1/talk.pdf unit-1/talk-1/talk.pdf.bak
node ../../../src/apps/cli/main.ts validate .
#   error V004 unit-1/talk-1: This talk has no slides. ...
#   1 error, 0 warnings. Fix the errors before publishing.
mv unit-1/talk-1/talk.pdf.bak unit-1/talk-1/talk.pdf
```

Run `website` on the broken folder too and compare: it builds and exits 0. The generated `json/` and `html/` folders are ignored by git.

## Read it in this order

1. **`src/apps/cli/main.ts`**: the three commands and the deliberately plain argument parsing for `validate`.
2. **`src/apps/cli/tutors.ts`**: `buildJson` and `buildWebsite` side by side. Look for the line that is *not* in `buildJson`: there is no call to decorate the course before it is written.
3. **`src/course/types/tutors-json.ts`**: the types and the schema written together. Note `unevaluatedProperties: false` on learning objects and the open `frontMatter` and `properties`. Then open `tutors-json.schema.json` beside it and see that it is the same thing as plain JSON.
4. **`tests/contract/schema.test.ts`**: the drift gate and the golden file. Read the failure messages; each says which command to run next.
5. **`tests/contract/golden/minimal-course.json`**: what the generator writes for `tests/fixtures/minimal-course/`. Compare it with the fixture's folders.
6. **`src/course/rules/tree.ts`**, then **`checks.ts`**, then **`finding.ts`** and **`report.ts`**: the validator, from the folder tree to the rules to the words an author reads.
7. **`tests/bdd/build.test.ts`** and **`tests/bdd/validate.test.ts`**: requirements 0007 to 0013, one `describe` per requirement, each titled with its sentence.
8. **`.dependency-cruiser.cjs`**: the layer rules, including `course-rules-knows-no-generator`.
9. **`docs/the-contract.md`** and **`docs/architecture.md`**: the reasoning, with diagrams.

## The checks

```bash
pnpm check            # types, layers, then every test
pnpm test:contract    # only the drift gate and the golden file
pnpm generate:schema  # rewrite the schema from tutors-json.ts
pnpm generate:golden  # rewrite the golden file; then read the diff
```

Both contract gates can be shown to work: change one character in `tutors-json.schema.json`, or a title in the golden file, and run `pnpm test:contract`. Put it back afterwards.

## This course

This course is in `learn/` and is built by the rung's own program:

```bash
pnpm learn
```

That runs `tutors validate`, `tutors build` and `tutors website` on `learn/`, writing `learn/json/` and `learn/html/`. Open `learn/html/index.html` in a browser. `tests/bdd/learn.test.ts` holds that the course builds, has two topics, conforms to the schema and validates with no findings.

## Try one exercise

The README lists four. The shortest is the first: add a field to a learning object in `src/course/generator/authoring/course-builder.ts` and run `pnpm test:contract`. Two gates fail, and they tell you two different things. Then do it properly: declare the field in `tutors-json.ts`, regenerate both files and read both diffs.
