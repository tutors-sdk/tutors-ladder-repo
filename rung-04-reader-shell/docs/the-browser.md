# The browser at rung 4

> The browser arrives over three rungs: **4** Skeleton, a shell and the course home page; **5**
> typed routes and the mono component framework; **6** theming, settings, the course tree and the
> calendar. This document is about the first of them. The diagrams, the rule table and the design
> decisions are in [architecture.md](architecture.md); this is the story of what the second reader
> found.

Rungs 2 and 3 made a claim and could not cash it: *the format is the product, and the static
site is merely its first consumer.* With one consumer that is an assertion about a program
nobody has written.

This rung writes it. `@tutors/reader` is a SvelteKit application that fetches `tutors.json`
over HTTP and draws the course home page. It shares `@tutors/model` and `@tutors/types` with the
generator and shares nothing else — not a template, not a route, not a line of layout.

And then the interesting part: **the second reader disagrees with the first about what a course
contains.** Rung 4's reader draws one page, so it meets only one of the disagreements head on; the
other two are measured or stated here so that rung 5, which navigates, is designed around them
rather than surprised by them.

---

## 1. `lo.route` is not unique

The obvious way to turn a URL back into a learning object is `lo.route`, which the authoring
side already writes into every learning object and which `decorateCourseTree` already indexes
into `course.loIndex`. It is in the contract. It is what the field is *for*.

It does not work.

| | pages | distinct `route` values |
|---|---|---|
| `minimal-course` | 12 | **10** |
| `demo-course` | 25 | **19** |

`route` is built as `/<type>/<course url>/<path>`, and a `unit` contributes no segment of its
own — so a unit is given its parent topic's route. In the demo course three units at the root
are all given the course's own route. `loIndex` is a `Map`, and a `Map` keeps the last writer,
so six of the demo course's twenty-five pages are not in it.

`github` learning objects are worse than non-unique. Their `route` holds a repository id:

```
"route": "tutors-sdk/tutors-mono-repo"
```

It is not a route at all.

**The static generator never noticed, and could not have.** It writes a folder per learning
object and a folder chain is unique by construction; it never asks the inverse question. A
browser has to, on every navigation, and the field it would naturally use loses pages.

Rung 4 does not navigate, so it does not have to choose a way round this yet. What it does is
leave the defect measured: `tests/unit/route-measurement.test.ts` decorates a built `tutors.json`
the way the reader does and counts the pages and their distinct routes.

```ts
test.each([
  { fixture: "minimal-course", pages: 12, distinct: 10 },
  { fixture: "demo-course", pages: 25, distinct: 19 }
])("$fixture has $pages pages and only $distinct distinct routes", …);
```

The day somebody fixes this upstream those numbers become equal, the test fails, and a person
reads the diff. There is no fix on this rung: changing `route` changes the published contract,
every generated site's URLs and the real reader's deep links. That is a conversation, not a
commit. What a rung can do is leave the thing measured instead of unmeasured, and rung 5 designs
its lookup around it.

## 2. The two readers will reach different sets of pages

The static site writes a page for every topic and side unit, and renders units inline on the
page that holds them. The mono-repo's reader does not make the same choices: it gives a page to
units, and to `web`, `archive`, `github` and `panelvideo` learning objects, whose cards in a
static site link straight out to the site, the zip, the repository or the video.

On this rung the question does not arise. The reader offers the home page and nothing else, and
its cards are `<article>`s, not links (`tests/component/home.test.ts` asserts that they stay that
way). It arises the moment a card leads somewhere, which is rung 5, and rung 5 answers it with an
asymmetric requirement rather than a forced equality (Rule 0019 there: the reader offers a page
for every page the static generator writes, except a learning object it draws in place).

The general shape is worth keeping: **when two implementations of one contract disagree, the
useful artefact is usually an asymmetric requirement plus a measured gap, not a forced
equality.** Forcing them equal here would mean giving the generator four kinds of page it has
no reason to write.

## 3. The format writes absolute URLs with a hole in them

```json
"img": "https://{{COURSEURL}}/topic-01/topic.png"
```

The authoring side cannot know where a course will be published, so it writes the host as a
placeholder. Every consumer has to fill it, and the two consumers here fill it differently:

- the **generator** rewrites each asset to a path relative to the page it is writing, because
  a static site has to work from a subdirectory and from a `file://` URL;
- the **reader** has `CourseService` decorate the course with the host it was fetched from, and
  `decorateCourseTree` fills `{{COURSEURL}}` before a card draws the picture.

The course service also uses the fetched document URL as the base for relative asset paths.

Rule 0016 checks the result in happy-dom: every card's picture points at the course's own origin.
That is as far as markup can go. `https:///topic-01/…` is perfectly good markup, and in a real
browser it resolves to a host named `topic-01` and loads nothing, so `tests/e2e/home.spec.ts` asks
the question only a browser can answer — did each picture in the deck load (`naturalWidth > 0`)?

One gap remains, and it is worth being honest about. The hole is filled with the host alone, and
the scheme in front of it is always `https://`, so a course served over plain http — the reader's
own Vite server, in development and in the browser tests — gets picture URLs such as
`https://localhost:4173/course.png`, which fail. `Image` then falls back to the type icon and leaves
no `<img>` behind, so the browser test's check passes with nothing to check. Rung 5's course service
keeps the protocol the course was fetched with and rewrites each picture to match.

---

## The build step, and what it costs

Rungs 1 to 3 ran TypeScript straight through Node: type stripping, no bundler, no config, and
`src/` contained nothing but source. A `.svelte` file is not JavaScript, so that ends here.

The cost is not the one people expect. It is not compile time; it is that **`src/` now
contains output**:

```
src/apps/reader/
  src/            source
  .svelte-kit/    SvelteKit's generated files   git-ignored
  build/          the site that ships          git-ignored
  static/         a course, built by tools/build-reader-course.ts   git-ignored
```

Three separate configurations had to learn that distinction on this rung — `.gitignore`,
`.dependency-cruiser.cjs` (whose `exclude` leaves out the reader's `.svelte-kit/`, `build/` and
`static/`) and `tests/architecture/packages.test.ts` (whose `GENERATED` pattern does the same). A
build step means "not everything under `src/` is source", and every tool that reads `src/` has to
be told.

`static/` is the smallest and most literal version of the whole rung. `tools/build-reader-course.ts`
runs `tutors build` on a fixture and copies the result there; Vite then serves it as if it had
been published. The authoring side writes a file, the reading side reads it, and nothing else
passes between them. A real deployment replaces that script with a URL and changes nothing
else.

## The gate the browser brings

```js
{
  name: "browser-packages-do-not-import-generator",
  from: { path: "^src/(apps/reader|services/course|ui/(components|navigation|primitives))/" },
  to: { path: "^src/course/generator/" }
}
```

`node:fs` does not exist in a browser. `@tutors/gen` reads folders and writes static sites, so it
may not be reached from the reader, the course service or the three UI packages — and nor may
`node:` itself, from the same packages, which is the second rule,
`browser-packages-use-no-node-builtin`. `@tutors/rules` is kept away by a different route: the
reader declares no dependency on it, and the package test below checks the reader's dependencies
exactly.

**This gate is only enforceable because `course/` was kept clean from rung 1.** The reader
depends on `@tutors/model` and `@tutors/types`, and between them those two have no `node:`
import at all. That is not luck; it is `course-types-import-nothing` finally being spent.
`tests/architecture/packages.test.ts` asserts it from the other side: none of the browser
packages contains a `node:` import, the reader depends on exactly `@tutors/course`,
`@tutors/model`, `@tutors/ui-components` and `@tutors/ui-navigators`, and `gen` and `rules` *do*
use the file system — a claim about a boundary has to state both sides or it is a claim about one
package.

Without the rule the failure arrives late and badly: a bundler error about `fs`, at the end of
an import chain, in a blank page.

## Four tiers, and what each one owns

| tier | runs | would catch |
|---|---|---|
| `tests/unit` | a function | the wrong answer |
| `tests/component` | one component in happy-dom | the wrong markup |
| `tests/bdd` | the route's `load` and the home page in happy-dom | the requirement unmet |
| `tests/e2e` | the shipped build in Chromium | everything *between* the parts |

Only the last builds with Vite, serves over HTTP, fetches across the network, applies the CSS
and draws the page the way a person sees it. It owns the failures that live in no single file: a
missing asset, a bundle that does not parse, a Tailwind or Skeleton class that generates no CSS
because `app.css` has no `@source` line for its package. That last one is green in every other
tier — the markup is right, the class names are right, and the page is unstyled — which is why
`tests/e2e/home.spec.ts` asserts on computed style and on pictures that loaded, not on markup. It
is also slower than everything else here put together, which is why there are three of them and
not thirty. An end-to-end test that re-proves what a component test proved buys nothing and is
paid for on every commit.

Two mechanical details are worth stealing, because both cost an hour to find:

**Cleanup belongs to the unit of meaning.** `afterEach(cleanup)` is how everybody wires up
Testing Library, and it silently breaks every Gherkin scenario — vitest-cucumber runs each
step as its own `test`, so the DOM rendered in `When` is thrown away before `Then` looks at
it. The failure says "unable to find an element" and points nowhere near the hook. So
`tests/component/setup.ts` registers no cleanup: `tests/component/home.test.ts` cleans up after
each test, and `tests/bdd/steps/home.steps.ts` cleans up after each *scenario*.

**Wait for something positive.** A test that waits for "not loading" passes instantly, because
the fetch has not started when the wait begins. Not-loading-yet and finished-loading look
identical. The home page's steps sidestep this by awaiting the route's `load` themselves and then
rendering `Composite` with the course it returned — or keeping the error it threw.

## Where the framework is allowed to be

SvelteKit owns URL parsing and calls the course service from `+page.ts`. The service owns
fetching, caching and decorating; the route passes the prepared course to the mountable
`Composite.svelte`. That keeps framework work in the route and course rendering testable on
its own.

> **Keep the part only the framework can run as small as you can make it, and the part that is
> yours mountable on its own.**

That trade recurs on every rung above this one, and it is why `tests/bdd/` can state the
reader's requirements in the same language as the generator's.

## Deliberately crude, and which rung fixes it

**Seven components, one page.** `Icon` and `Image` in `@tutors/ui-primitives`, `TutorsShell` and
`MainNavigator` in `@tutors/ui-navigators`, and `Composite`, `UnitPanel` and `Card` in
`@tutors/ui-components`, lifted from the mono-repo and trimmed to what the home page needs. The
shell is a lite version, and the components sit under `learning-objects/layout` and
`learning-objects/structure`, which is not yet the mono-repo's naming. Rung 5 lifts the real shell
and flattens the components into `content/`, `layout/` and `structure/`, as kinds of page arrive.

**The course is named by the query string.** `?course=` is enough for one page, but any link
would lose it, and the course id in the path is a placeholder whenever `?course=` is present.
Rung 5 makes every card a link and the course part of every URL.

**State is the service's cache and nothing else.** `CourseService` keeps each course it has
fetched in a `Map` keyed by course id, so a second visit is not a second fetch, and the layout
reads the course from `page.data`. There is no invalidation, and nothing outlives a page but the
cache. Every scenario clears it by hand, because a module-level cache outlives the test that
filled it. Rung 5 brings `platform/runes` for the current course and learning object, and the
first state that genuinely outlives a page — theme and settings preferences — arrives on rung 6.

**No sanitiser, because there is nothing to sanitise yet.** `contentMd` in `tutors.json` is
already HTML — markdown-it ran at build time — but the home page draws none of it: there is no
`{@html}` anywhere on this rung. The first components that draw a course's HTML, `Note` and `Lab`,
arrive on rung 5, and `sanitize` (DOMPurify) arrives with them.
