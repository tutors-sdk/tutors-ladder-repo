# The browser at rung 4

> **Restructure note (2026-12).** This document was written for the previous version of rung 4
> — a complete catch-all reader in one rung. The browser is now three rungs: **4** Skeleton,
> shell and course home page; **5** typed routes and the mono component framework; **6**
> theming, settings, course tree and calendar (a course fully rendered, dynamic kinds
> excluded). What follows was design input for rung 5, which is now built: the three reader
> disagreements (§1–3), the build-step cost, and the browser gate are unchanged by the split.
> Rung 4 follows the mono-style `(course-reader)/course/[courseid]` route flow, with a small
> `CourseService` and a focused `Composite.svelte` for the course home page. Rung 5's own
> account, including where it departs from what follows, is `docs/the-routes.md`.

Rungs 2 and 3 made a claim and could not cash it: *the format is the product, and the static
site is merely its first consumer.* With one consumer that is an assertion about a program
nobody has written.

This rung writes it. `@tutors/reader` is a SvelteKit application that fetches `tutors.json`
over HTTP and renders a course. It shares `@tutors/model` and `@tutors/types` with the
generator and shares nothing else — not a template, not a route, not a line of layout.

And then the interesting part: **the second reader disagreed with the first about what a
course contains.** Three times, each time in a way the first reader had no way to notice.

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

(28 and 22 since rung 5 added a panel talk, a panel note and a podcast to the demo course.)

`route` is built as `/<type>/<course url>/<path>`, and a `unit` contributes no segment of its
own — so a unit is given its parent topic's route. In the demo course three units at the root
are all given `/course/course`, which is the course's own route. `loIndex` is a `Map`, and a
`Map` keeps the last writer, so six of the demo course's twenty-five pages are not in it.

`github` learning objects are worse than non-unique. Their `route` holds a repository id:

```
"route": "tutors-sdk/tutors-mono-repo"
```

It is not a route at all.

**The static generator never noticed, and could not have.** It writes a folder per learning
object and a folder chain is unique by construction; it never asks the inverse question. A
browser has to, on every navigation, and the field it would naturally use loses pages.

The previous version of this rung navigated by the **id chain** instead — the folder names,
which is what `id` holds. Rung 5 does not: it looks the whole URL up as the real reader does,
and keeps units from hiding their topics by finding topics in an index of their own (see
`docs/the-routes.md`). `tests/unit/route-measurement.test.ts` records the defect as a
measurement rather than a comment:

```ts
test.each([
  { fixture: "minimal-course", pages: 12, distinct: 10 },
  { fixture: "demo-course", pages: 25, distinct: 19 }
])("$fixture has $pages pages and only $distinct distinct routes", …);
```

The day somebody fixes this upstream those numbers become equal, the test fails, and a person
reads the diff. There is no fix on this rung: changing `route` changes the published contract,
every generated site's URLs and the real reader's deep links. That is a conversation, not a
commit. What a rung can do is leave the thing measured instead of unmeasured.

## 2. The two readers reach different sets of pages

The previous version of this rung required one direction, and only one: the reader shall reach
every page the static generator writes. Its reader gave a page to units, which the generator
renders inline on the parent topic, and to `web`, `archive`, `github` and `panelvideo`
learning objects, whose cards in a static site link straight out to the site, the zip, the
repository or the video.

Rung 5's reader, lifted from the mono-repo, takes the other side of most of those decisions, and
`tests/bdd/features/navigation.feature` (Rule 0019) compares the two in both directions: every
page its cards open is a static page, and the static pages it has no page for are the units at
the course root and the panel notes, which it draws in place.

Neither behaviour is wrong. What would be wrong is for them to differ without anybody having
decided, so the gap is enumerated in a test too.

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
- the **reader** decorates the course with its published host, filling `{{COURSEURL}}` before
  a card renders the image.

The course service also uses the fetched document URL as the base for relative asset paths.

**Which tier found this?** Only the end-to-end one. The markup was right, the href was right,
the component tests were green, and `https:///topic-01/…` resolves to the host `topic-01`
in a real browser. Nothing short of a real request could tell.

---

## The build step, and what it costs

Rungs 1 to 3 ran TypeScript straight through Node: type stripping, no bundler, no config, and
`src/` contained nothing but source. A `.svelte` file is not JavaScript, so that ends here.

The cost is not the one people expect. It is not compile time; it is that **`src/` now
contains output**:

```
src/apps/reader/
  src/            source
  .svelte-kit/    Vite's output          git-ignored
  build/          the site that ships    git-ignored
  static/         a course, built by tools/build-reader-course.ts
```

Three separate configurations had to learn that distinction on this rung — `.gitignore`,
`.dependency-cruiser.cjs` (which otherwise cruised the server bundle and found `async_hooks`
in it) and `tests/architecture/packages.test.ts`. A build step means "not everything under
`src/` is source", and every tool that reads `src/` has to be told.

`static/` is the smallest and most literal version of the whole rung. `tools/build-reader-course.ts`
runs `tutors build` on a fixture and copies the result there; Vite then serves it as if it had
been published. The authoring side writes a file, the reading side reads it, and nothing else
passes between them. A real deployment replaces that script with a URL and changes nothing
else.

## The gate the browser brings

```js
{
  name: "the-browser-touches-no-file-system",
  from: { path: "^src/apps/reader/" },
  to: { path: "^src/course/(generator|rules)/" }
}
```

`node:fs` does not exist in a browser. `@tutors/gen` reads folders and writes static sites, while `@tutors/rules` walks them, so neither package may be reached from the reader — and
nor may `node:` itself, which is the second rule.

**This gate is only enforceable because `course/` was kept clean from rung 1.** The reader
depends on `@tutors/model` and `@tutors/types`, and between them those two have no `node:`
import at all. That is not luck; it is `course-types-import-nothing` finally being spent.
`tests/architecture/packages.test.ts` asserts it from the other side, and also asserts that
`gen` and `rules` *do* use the file system — a claim about a boundary has to state
both sides or it is a claim about one package.

Without the rule the failure arrives late and badly: a bundler error about `fs`, at the end of
an import chain, in a blank page.

## Four tiers, and what each one owns

| tier | runs | would catch |
|---|---|---|
| `tests/unit` | a function | the wrong answer |
| `tests/component` | one component in happy-dom | the wrong markup |
| `tests/bdd` | the app shell in happy-dom | the requirement unmet |
| `tests/e2e` | the shipped build in Chromium | everything *between* the parts |

Only the last builds with Vite, serves over HTTP, fetches across the network, applies the CSS
and follows a link the way a person does. It owns the failures that live in no single file: a
missing asset, a 404 on the catch-all route, a bundle that does not parse — and finding #3
above. It is also slower than everything else here put together, which is why there are five
of them and not fifty. An end-to-end test that re-proves what a component test proved buys
nothing and is paid for on every commit.

Two mechanical details are worth stealing, because both cost an hour to find:

**Cleanup belongs to the unit of meaning.** `afterEach(cleanup)` is how everybody wires up
Testing Library, and it silently breaks every Gherkin scenario — vitest-cucumber runs each
step as its own `test`, so the DOM rendered in `When` is thrown away before `Then` looks at
it. The failure says "unable to find an element" and points nowhere near the hook. Component
tests clean up after each test; the steps file cleans up after each *scenario*.

**Wait for something positive.** `await waitFor(() => expect(queryByTestId("loading")).toBeNull())`
passes instantly, because the `$effect` that starts the fetch has not run when `render`
returns. Not-loading-yet and finished-loading look identical. Wait for the course, or for the
error.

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

**Seven flat components, barely styled.** One `LoPage.svelte` with an `{#if}` renders every
kind, where the generator has a Vento template per kind. Neither is wrong; they are the same
decision taken at different sizes. Watch what happens to that file as kinds are added, and
rung 5 — typed routes over the mono component framework (`ui-primitives` → `ui-navigators` →
`ui-components`, lifted and trimmed) — explains itself. *(Previous version's code; rung 5 now
has the typed routes, described in `docs/the-routes.md`.)*

**State is a module-level variable.** `course` is one `$state` object, fetched on demand, no
cache, no invalidation; a second page asks and it is fetched again. Wasteful and obvious. The
tell is in the tests: every scenario has to reset it by hand, because a module-level variable
outlives the test that used it. Rung 5 lifted the mono-repo's course service, which caches
courses, labs and notes, and the shared page state in `platform/runes`; the first state that
genuinely outlives a page — theme and settings preferences — arrived on rung 6, in
`docs/the-preferences.md`.

**`{@html}` with no sanitiser.** `contentMd` in `tutors.json` is already HTML — markdown-it
ran at build time — so neither renderer parses markdown at display time, and `Markdown.svelte`
is four lines. Four lines containing exactly the shape of an XSS hole. It is safe here only
because the course is one we built. The real reader runs it through DOMPurify. The plan had
that arriving at rung 7, which lets other people supply content; it arrived at rung 5 instead,
because the mono-repo's `Note` and `Lab` are lifted there and do not come without it.
