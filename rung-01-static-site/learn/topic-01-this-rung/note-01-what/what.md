---
icon:
  type: mdi:map-outline
  color: info
---

# What this rung is

Rung 1 is one Node program with one command. Run `tutors website` inside a course folder and it
reads the folders and markdown an author already writes, builds an in-memory `Course`, and writes
a complete static website into `html/`. There is no server, no account, no database and no build
step: Node 24 runs the TypeScript as it is.

Everything on this rung is new, because it is the first. The rung brings four things.

## A program in three folders

```
src/
  apps/cli/              main.ts (the command) and tutors.ts (the composition root)
  course/model/          the in-memory Course: types, the tree decorator, markdown rendering
  course/generator/
    authoring/           a folder of markdown becomes a Course
    site/                a Course becomes a website, through Vento templates
```

`course/model/` is about 1,500 lines and imports nothing else of ours. `authoring/` is about 800
lines and `site/` about 500, plus the templates in `site/templates/`. `apps/cli/` is under 100
lines.

## A format that is just folders

A course is a folder with a `course.md` at its root. The kind of each learning object is the
first part of its folder's name: `topic-…`, `unit-…`, `note-…`, `talk-…`, and `book-…`, which
becomes a lab. There is no manifest and no registry. `getLoType` in
`src/course/generator/authoring/resource-builder.ts` does the typing, and
`docs/the-format.md` lists the kinds.

The vocabulary in `src/course/model/types/type-utils.ts` names nineteen kinds. Sixteen render on
this rung. `quiz`, `notebook` and `whiteboard` are typed and then have no template, because each
needs something that only arrives later: a marker, a kernel, somewhere to keep a drawing.

This course uses three kinds: a course, two topics and six notes. Each card shows an Iconify icon
named in the note's frontmatter, which is one of the three ways a card gets its picture.

## Architecture written as rules

`.dependency-cruiser.cjs` holds five rules over paths. The model imports nothing of ours; the
site half never imports the authoring half; only the CLI composes; there are no cycles; and an
unimported module is reported. `pnpm check:layers` runs them.

## Requirements written as test titles

`tests/bdd/website.test.ts` holds six requirements, numbered 0001 to 0006. Each is the title of
a `describe`, written as one EARS sentence with one "shall", and the `it` blocks inside are the
proof. `tests/unit/` tests the parts: folder typing, pictures, parsing a course on its own, and
building this course.

`pnpm check` runs the type check, the layer rules and every test. It needs no network and no
account.

## The release idea

Each rung of the ladder also carries one idea about releasing software. Rung 1's is the
simplest: a version, a changelog and a tag. The rung's version lives in one place, the `version`
field of its root `package.json`, and a release is a tag `rung-01-vX.Y.Z` with the changelog's
section as its notes. `docs/the-release.md` states what the rung promises, and the last note of
the companion topic explains the idea.

Read next: [why the rung exists](../note-02-why/index.html).
