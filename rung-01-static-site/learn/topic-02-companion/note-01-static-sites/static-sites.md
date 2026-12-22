---
icon:
  type: mdi:file-tree-outline
  color: info
---

# Static site generation: parse, model, render

A static site generator turns source files into a folder of finished HTML, ahead of time. The
pages are written once, when the author builds, and served as plain files afterwards. Nothing
runs on a server when a reader asks for a page. Jekyll, Hugo, Eleventy and Sphinx all work this
way, and so does `tutors website`.

## Why build ahead of time

A site built ahead of time can be hosted anywhere that serves files, or opened straight from a
disk. It has no database to keep running and nothing on the server for an attacker to reach. It
is fast, because every page already exists. The cost is that the content is fixed at build time:
anything that depends on the reader, such as a login or a live count of who is online, needs
something else. On the Tutors ladder that something else arrives later, with the reader on rung 4
and the server on rung 7.

## Three stages

Most generators, however large, have the same three stages.

1. **Parse.** Read the source: walk the folders, read each file, split frontmatter from the body.
   On this rung that is `src/course/generator/authoring/`. `buildTree` walks the course and types
   each folder by its name; `buildCourse` turns each typed folder into a learning object.
2. **Model.** Hold the result as data, in a shape that knows nothing about files or HTML. Here
   that is the `Course` in `src/course/model/`: a tree of `Lo` values, with routes, indexes and
   walls added by `decorateCourseTree`.
3. **Render.** Walk the model and write output, usually through templates. Here that is
   `src/course/generator/site/`, which picks a Vento template per kind and writes one
   `index.html` per page.

## Why the model matters

The model is the part that makes the other two replaceable. If rendering reads the model and
never the source files, you can add a second renderer, or a second output format, without
touching the parser. You can also test the parser on its own: `tests/unit/parse-course.test.ts`
checks the `Course` that comes out of a fixture and never looks at any HTML.

This is the same idea as a compiler's front end, intermediate representation and back end. A
compiler that parses straight into machine code cannot gain a second target cheaply. One that
parses into an intermediate form can. Rung 2 makes the point concrete: it adds `tutors build`,
a second output that writes the same `Course` out as JSON.

## Templates

Templates keep markup out of program code. A template is a page with holes in it, filled from the
model at build time. This rung uses Vento, a small JavaScript template engine; Liquid, Nunjucks
and Handlebars are similar. The useful discipline is that a template only reads what it is given
and does no work of its own, so the model stays the single source of truth.

## Read further

- The documentation of an established generator, such as Hugo's or Eleventy's, for the same three
  stages at a much larger scale.
- Alfred V. Aho, Monica S. Lam, Ravi Sethi and Jeffrey D. Ullman, *Compilers: Principles,
  Techniques, and Tools* (2nd edition), for front ends, intermediate representations and back
  ends.
- The CommonMark specification, which defines the markdown that `markdown-it` parses on this rung.
