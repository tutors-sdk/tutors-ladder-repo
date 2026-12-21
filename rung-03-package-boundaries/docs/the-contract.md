# The contract at rung 3

Rung 1 had a `Course` object that existed for about forty milliseconds and then became HTML.
Nothing outside the process ever saw it, so its shape was nobody's business but ours.

`tutors build` changes that. The course becomes a file, the file gets read by programs we did
not write, and its shape becomes a promise.

## Three artefacts, one truth

```
src/course/types/
  tutors-json.ts            the TypeScript types AND the JSON Schema, written together
  tutors-json.schema.json   generated from it, committed
tests/contract/
  schema.test.ts            fails when those two disagree
  golden/minimal-course.json  what the generator writes today, committed
```

The contract has to exist twice. This program wants TypeScript types so the compiler can check
it; a tool written in Python or Go wants plain JSON Schema and cannot parse TypeScript. Two
hand-maintained copies of one truth is a bug with a date on it, so:

> **Generate. Commit. Gate.**
>
> One is generated from the other (`pnpm generate:schema`), the generated one is committed so
> it appears in a diff and a human reviews it, and a test fails the moment they drift.

The real repository applies these same three steps to its JSON schema, its api-surface reports
and its Vento templates. It is the pattern, not the file, that is worth taking away.

## What is *not* in tutors.json

The most important line in `buildJson` is a line that is not there.

```ts
// buildWebsite, on the way to HTML:
decorateCourseTree(course);     // inside generateStaticSite

// buildJson:
                                // ← nothing
fs.writeFileSync(..., JSON.stringify(course));
```

`decorateCourseTree` adds `courseId`, `courseUrl`, `isPortfolio`, the learning-object index,
the topic index and the walls. Every one of those is something *a reader* needs. Write them
into the file and the file stops being the course and starts being one reader's view of the
course — and the second reader, when it arrives, has to pretend to be the first.

So the file holds what the folder said, and nothing else. Rule 0009 in
`tests/bdd/features/build.feature` asserts the absence, field by field, because an absence is the one
kind of bug a test has to go looking for.

The same instinct explains `"img": "https://{{COURSEURL}}/course.png"`. The generator does not
know where the course will be published, so it declines to guess, and leaves a hole for
whoever does.

## Strict where we write, open where the author writes

```ts
unevaluatedProperties: false    // on every learning object
frontMatter: { type: "object" } // open
properties: { type: "object" }  // open
```

Learning objects are strict: a change in the generator that adds, renames or drops a field
fails `tests/contract/schema.test.ts` until `tutors-json.ts` says so. That is the gate doing
its job, and the right response is usually to update the schema in the same commit — not to
loosen it.

Front matter and `properties.yaml` are open, because those are the *author's* keys. We do not
get to tell a lecturer which keys they may put in their own YAML, and a contract that tried
would be broken by the first course that used a key we had not thought of.

## The golden file

`tests/contract/golden/minimal-course.json` is the document this generator writes for that
course today, 11 kB of it, committed.

It is not a cache and it is not a snapshot to be regenerated when red. It is a record, and its
only job is to make a change in the generator's output **visible in review**. A commit that
changes the golden file and does not say why in its message is a commit worth asking about.

```bash
pnpm generate:golden    # only when you meant to; then read the diff
```

Two details that make it work at all:

- **The course's `id` is its folder's name.** A test building in `mkdtempSync`'s random
  directory gets a different document every run. `tests/support/courses.ts` copies the fixture
  into a folder *of the same name* for exactly this reason, and there is a test asserting the
  output is stable across two runs — so the day something else goes non-deterministic, that
  test names it rather than the golden failing mysteriously.
- **The schema test and the golden test fail differently.** One says "run
  `pnpm generate:schema`". The other says "the generator's output changed — if that is
  intended, run `pnpm generate:golden` and read the diff". A gate whose failure message does
  not say what to do next is a gate someone eventually deletes.

## Where validation sits, and why it is not here

`tutors validate` does not read `tutors.json`. It reads the folder.

```
tutors build      course/generator → course/types  the folder, serialised
tutors validate   course/rules                    the folder, judged
```

The reason is in `src/course/rules/tree.ts`, and it is the most useful thing the validator
does: **it can talk about folders the generator throws away.** A folder whose name starts with
no learning-object kind is dropped, along with everything inside it, and no amount of staring
at the built site will tell an author why their week's work is missing. By the time
`parseCourse` has returned, the evidence is gone.

So the rules build their own tree — every folder, typed as the generator types it, nothing
pruned — and `.dependency-cruiser.cjs` has a rule called `rules-knows-no-generator` that
stops the two quietly merging.

They do share one thing, deliberately: the kind list comes from `course/model`, so the
validator types a folder *exactly* as the generator does. That is the part that must never
drift, and sharing the list is how.
