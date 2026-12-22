---
icon:
  type: mdi:help-circle-outline
  color: warning
---

# Why it exists

There is no rung below this one. What comes before rung 1 is the view most Tutors authors have:
you write folders of markdown, a program you have never opened turns them into a site, and the
rules about what a folder means are things you learnt by trying. The real Tutors repository
does not help much from the outside. It has dozens of packages, several applications, a reader,
a server and a large body of assurance code, and the part that reads a course is hard to find
among them.

Rung 1 solves that problem by being the smallest honest version of the program. It is the part
of Tutors that needs nothing but files, lifted out and arranged so that it can be read in an
afternoon.

## Why a static site first

`website` is one of the real `tutors` program's six commands. The other five need something this
rung does not have: `build` writes a `tutors.json` for a reader that does not exist yet,
`validate` needs a schema, and `import`, `rewire` and `create` belong to the wider product.
`website` needs only a folder in and a folder out, so it is the whole of rung 1.

A static site is also the easiest output to check. Open `html/index.html` in a browser and you
can see whether the program understood your course. There is no service to start and nothing to
log in to.

## Why the layers are there already

Three folders do not need rules, you might think. The rules are there because the shape is the
lesson. A course is parsed into a model, and the model is rendered into pages. If rendering could
read the author's files directly, a second consumer of a `Course`, such as the JSON writer that
arrives on rung 2 or the browser reader of rung 4, would have to untangle it first. Keeping the
halves apart now is cheap. Separating them later is not.

The same goes for the composition root. `buildWebsite` in `src/apps/cli/tutors.ts` is the only
place that knows the order of the steps, and it takes the steps as a `Generator` argument so a
test can stand in for any one of them. That is how requirement 0001 is proved: a build whose
rendering fails must not copy the assets, because a half-written `html/` that looks finished is
worse than no folder at all.

## Why a release idea on the first rung

A program that others run needs a way to say which version they ran. Rung 1 is where that starts,
with the plainest form: one version number, a changelog a person writes, and a tag on the commit
that was released. Later rungs build on it, but they do not replace it.

## What this rung leaves open

The `Course` never leaves the process. It exists in memory between `parseCourse` and
`generateStaticSite` and is then thrown away. Nothing else can read it, and nothing checks that a
course is well formed: a misnamed folder simply disappears from the site. Rung 2 writes the course
out as `tutors.json`, gives it a schema, and adds `tutors validate` to report those folders.

Read next: [a tour of the code](../note-03-tour/index.html).
