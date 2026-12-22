---
icon:
  type: mdi:compass-outline
  color: success
---

# A tour of the code

The program is about 2,900 lines. You do not need to read all of it. This order gives you the
shape in about an hour.

## 1. Run it

From the rung's folder:

```bash
pnpm install
pnpm check                 # types, layer rules and tests
pnpm learn                 # builds this course into learn/html/
```

Open `learn/html/index.html` in a browser. Then build the larger fixture, which shows how freely
composites can nest:

```bash
cd tests/fixtures/demo-course
node ../../../src/apps/cli/main.ts website
```

## 2. The front door and the composition root

`src/apps/cli/main.ts` parses one command and calls `buildWebsite`. `src/apps/cli/tutors.ts` is
the composition root: about twenty lines that check for `course.md`, load KaTeX, parse the
course, render the site and, only if rendering succeeded, copy the assets. Read the `Generator`
interface and its comment; it is the seam the tests use.

## 3. How a folder gets its kind

`src/course/generator/authoring/resource-builder.ts` and `file-utils.ts`. `buildTree` walks the
folder; `getLoType` matches each path against the list of kinds, and a folder with no kind
inherits the kind of its nearest typed ancestor. That is why `img/` inside a lab belongs to the
lab. `tests/unit/folder-typing.test.ts` shows the rule case by case.

## 4. How frontmatter becomes a learning object

`src/course/generator/authoring/course-builder.ts` has one small `build…` function per kind.
`buildTalk` looks for a PDF, `buildLab` walks the numbered steps, `buildWeb` reads the `weburl`
file. This is the file you would change to add a kind.

## 5. The model in the middle

`src/course/model/types/learning-objects.ts` defines `Lo`, `Composite`, `Course` and the rest.
`src/course/model/services/lo-tree.ts` holds `decorateCourseTree`, which fills in routes,
indexes, icons and walls after parsing. Treat this folder as reference: open it when one of the
other files raises a question.

## 6. How a learning object becomes a page

`src/course/generator/site.ts` is the face of the rendering half. It calls
`emitStaticCourse` in `site/course-emitter.ts`, which walks the decorated tree and picks a Vento
template by kind from `site/templates/`. `Note.vto` drew the page you are reading.

One thing to know before you edit a template: the build renders from the strings bundled in
`site/vento-templates.ts`, not from the `.vto` files, so a change to a `.vto` file has no effect
until the bundled copy is updated by hand.

## 7. The requirements

`tests/bdd/website.test.ts`. Run `pnpm test:bdd` and the output reads as the six requirements
with their evidence beneath them. `tests/unit/learn.test.ts` builds this course and checks it has
its two topics.

## Where to read more

- The rung's `README.md`: the reading order, exercises and what is left out.
- `docs/architecture.md`: diagrams of the program and the decisions behind it.
- `docs/the-format.md`: the kinds, how composites nest, and how a card gets its picture.
- `docs/the-release.md`: what a release of this rung promises.

Then go on to [the companion topic](../../topic-02-companion/index.html).
