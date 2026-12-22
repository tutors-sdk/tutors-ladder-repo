---
icon:
  type: mdi:help-circle-outline
  color: 00979b
---

# Why it matters

Once the course becomes a file, programs you did not write depend on its shape, and a folder can be wrong in ways the site will never show.

## What rung 1 left open

On rung 1 the course was a `Course` object that existed for the length of one run and then became HTML. Nothing outside the process ever saw it, so its shape was nobody's business. The root `docs/the-ladder.md` puts what rung 1 leaves open in one line: *the Course never leaves the process.*

That is fine for one website. It is not fine for Tutors as a whole, where the same course is read by a reader app, by Tutors Live, and by tools in the mono-repo. Each of those needs the course as data, not as pages.

## The first problem: a file is a promise

`tutors build` writes `tutors.json`. The moment that file exists, a reader, a script or a tool in another language can start to depend on it. Rename a field and they break, without the generator noticing anything. So the shape has to be written down somewhere other than in the generator's code, in a form other programs can read. That is the schema in `src/course/types/tutors-json.schema.json`.

Writing it down is not enough on its own: a schema that drifts from what the program actually writes is worse than none, because people trust it. So rung 2 adds two gates, the drift gate and the golden file, that fail when the generator, the TypeScript types and the schema stop agreeing.

There is a second, quieter decision. `tutors build` writes the course **before** `decorateCourseTree` runs. Decoration adds `courseId`, `courseUrl`, the indexes and the walls, which one reader needs and another might not. Writing them into the file would make the file one reader's view of the course. Requirement 0009 in `tests/bdd/build.test.ts` checks that those fields are absent.

## The second problem: a broken course still builds

Take the demo course, remove the PDF from a talk, and run `tutors website`. It builds, exits 0, and draws a talk card that points at slides that are not there. Worse, a folder whose name does not start with a learning-object kind (`week-3/` instead of `topic-03-week/`) is dropped by the generator with everything inside it, and nothing in the built site says why.

By the time the generator has finished, that evidence is gone. This is why `tutors validate` does not call the generator. `src/course/rules/tree.ts` builds its own tree of every folder, typed with the same kind list the generator uses, and `V002` can then say: *nothing in this folder will appear in your course*. The architecture rule `course-rules-knows-no-generator` keeps the two apart, and they share only the kind list, which is the one thing that must never differ between them.

## Why the two commands arrive together

The rung's README puts it this way: *a published contract with no checker is a promise with no way to tell it has been broken.* `build` publishes the course; `validate` lets an author find out, before publishing, whether their folder will produce a sound one. Neither is much use without the other.

## What it costs

Sharing the kind list is not free: `course/types` imports one file from `course/model`, allowed by name in `.dependency-cruiser.cjs` with the reason written above the rules. The README calls this a deliberate weakening, made in the open. And `validate` still imports the whole program to reach eight pure functions; rung 3 gives each area a package of its own and boundaries that make that cost visible.
