---
icon:
  type: mdi:file-compare
  color: f59e0b
---

# Golden files

A golden file is a committed copy of what a program produces today, kept so that any change to that output shows up in review.

## The idea

A golden file test runs the program on a fixed input, compares the output with a file in the repository, and fails if they differ. The committed file is the "golden" or "approved" output. The idea has several names: *golden master*, *approval testing*, *snapshot testing*, and, when it is used to pin down the behaviour of code nobody fully understands, *characterisation testing*.

What it checks is not that the output is correct, but that it has not changed without someone noticing. That is a different promise from an ordinary assertion, and it is useful exactly where writing every assertion by hand would be impractical: a generator whose output is hundreds of fields deep.

## On rung 2

`tests/contract/golden/minimal-course.json` is what `tutors build` writes for `tests/fixtures/minimal-course/`, about 12 kB of it, pretty-printed so a diff reads line by line. `tests/contract/schema.test.ts` builds the fixture again and compares the result with the file.

The schema and the golden file check different things. The schema says what *any* `tutors.json` may look like; the golden file says what *this* generator writes for *this* course. A change can pass one and fail the other: a new optional field the schema allows still changes the golden file, and a reviewer sees it.

## What makes one work

**The output must be deterministic.** A golden test is only as stable as the program. On rung 2 the course's `id` is its folder's name, so a build in a randomly named temporary folder writes a different document each time. `tests/support/courses.ts` copies the fixture into a folder of the same name for that reason, and a second test checks that two builds write the same bytes, so the next source of non-determinism is named rather than hidden. Dates, random ids, absolute paths and the order of keys in a map are the usual suspects. Line endings are another: the ladder keeps text files LF so a Windows checkout does not change the golden bytes.

**Updating it must be a decision.** `pnpm generate:golden` rewrites the file. The test's failure message says *if that is intended, run `pnpm generate:golden` and read the diff*. The risk with any snapshot test is that people learn to regenerate it whenever it goes red, at which point it checks nothing. A golden file is a record, not a cache; a commit that changes it should say why.

**The input must be small and chosen.** The fixture is a short course that still covers a lecture, a lab, a note, links and an archive. A golden file of a large, real course would change for reasons unrelated to the generator, and nobody would read the diff.

## When not to use one

A golden file cannot tell a good change from a bad one; only the reviewer can. Where a property can be stated (*the file carries no `courseId`*), state it as an ordinary assertion, as requirement 0009 does. Use the golden file for the rest: the many details that matter mostly because they did not change.

## Read further

- Michael Feathers, *Working Effectively with Legacy Code* (Prentice Hall, 2004), on characterisation tests.
- Gerard Meszaros, *xUnit Test Patterns: Refactoring Test Code* (Addison-Wesley, 2007).
- The ApprovalTests project, at approvaltests.com.
