# Rung 4 — Skeleton, a shell, and the course home page

> **Status: rebuilt (2026-12).** The browser used to be a single rung — a complete
> catch-all reader with flat, unstyled components. It is now three rungs (4: this one;
> 5: typed routes + the mono component framework; 6: theming, settings, tree + calendar),
> and this folder is the rung‑4 shape described below: Skeleton styling, a lite shell, and
> the course home page only. The design notes in `docs/the-browser.md` (the three reader
> disagreements from the previous version) survive the rebuild and become rung 5's
> route-design constraints; the `lo.route` measurement is kept as a unit test.

Rungs 2 and 3 kept saying *the format is the product, and the static site is merely its first
consumer*. This rung writes the second consumer — but deliberately only as far as the course
home page. Navigation, the component framework and theming are rungs 5 and 6, and the seams
are left visible on purpose.

```
a folder of markdown
        │
   tutors build
        ▼
   tutors.json  ──┬──→  @tutors/static   →  a folder of index.html   (rung 1)
                  └──→  @tutors/reader   →  a browser application    (this rung: home page only)
```

`@tutors/reader` is a SvelteKit app that fetches `tutors.json` over HTTP. It shares
`@tutors/model` and `@tutors/types` with the generator and shares nothing else — not a
template, not a route, not a line of layout.

## Start here

```bash
pnpm install
pnpm dev                   # build a course, serve the reader on :5173
pnpm check                 # types · layers · dead code · tests
```

The fixture course is the default. To point this same reader at any published course, pass
the URL of its `tutors.json` document:

```text
http://localhost:5173/?course=https%3A%2F%2Fexample.org%2Fcourse%2Ftutors.json
```

The course host must allow browser requests from the reader's origin (CORS). Asset URLs
are resolved from the fetched document, so images and other course resources stay on the
course host. For a fixed deployment, set `PUBLIC_COURSE_URL` at build time instead.

`pnpm dev` runs `tutors build` on a fixture course first, into
`src/reading/reader/static/`. Vite then serves it as if it had been published. Swap the
course:

```bash
pnpm generate:reader-course demo-course && pnpm --filter @tutors/reader dev
```

## What this rung brings

**Skeleton, wired the mono-repo's way.** The reader's `app.css` replicates
`apps/reader/src/app.css` in `tutors-mono-repo`: Tailwind CSS 4 with the typography and forms
plugins, `@skeletonlabs/skeleton` and `@skeletonlabs/skeleton-svelte`, and the cerberus,
terminus and rose Skeleton themes imported. (The themes are *imported* here and *switchable*
on rung 6 — importing early is what makes the Tailwind `@source` wiring provable now.)

The `@source` directives are the part with no analogue in rungs 1–3: Tailwind only generates
classes it can see, so the stylesheet declares the `.svelte` files of the packages it styles.
Forget one and the failure is silent — markup right, classes present, no CSS — which is why
this rung's e2e tier asserts on computed style in a real browser, not on markup.

**An app shell, and one page inside it.** A focused `TutorsShell` and `MainNavigator`
wrap `/course/[courseid]` — the course title and the deck of its top-level cards.
They live in `src/packages/svelte/ui-navigators`, alongside the small `ui-primitives`,
`ui-components`, and `course` packages that the reader uses. Their paths follow the mono
repo's package layout; rung 4 includes only the home-page slice.

**Cards that go nowhere.** Clicking a home-page card does nothing, because there is no other
route. That is not an oversight to apologise for; it is the rung's stated tension, and rung 5
exists to resolve it with the full typed-route range.

## What changed since rung 3

```
src/
  format/        types/ · model/ · rules/        unchanged
  authoring/     gen/                            unchanged
  reading/
    static/      @tutors/static                  still here, still passing
    reader/    ← @tutors/reader                  SvelteKit, adapter-static, ssr: false
      src/app.css                 ←  Tailwind 4 + Skeleton 5 (mono wiring)
      src/routes/+page.ts         ←  redirects to the local sample course
      src/routes/(course-reader)/ ←  shell layout + course/[courseid] loader and page
  packages/svelte/
    course/                       ←  address resolution · fetch · decorate · cache
    ui-navigators/                ←  TutorsShell · MainNavigator
    ui-primitives/                ←  Icon · Image
    ui-components/                ←  Composite · Card · UnitPanel
  cli/           @tutors/cli                     unchanged
tools/
  build-reader-course.ts  ←  tutors build → the reader's static/ folder
tests/
  component/     ←  happy-dom, @testing-library/svelte: shell + home
  e2e/           ←  playwright: home renders both fixtures; Skeleton classes resolve
  bdd/features/home.feature  ←  Rules 0014–0016 (navigation Rules return on rung 5)
playwright.config.ts  ←
vitest.config.ts      two projects: node and component
```

## The three disagreements (carried into rung 5)

The previous version of this rung built a complete reader and produced three disagreements
between it and the static generator, each invisible to the first reader. The restructure
keeps them as rung 5's design constraints, with the measurements committed in tests:

1. **`lo.route` is not unique** — 12 pages / 10 distinct routes (minimal), 25 / 19 (demo).
   A `unit` inherits its parent topic's route; `loIndex` silently drops pages; a `github`
   object's `route` is a repository id. So: navigate by id chain, never by `loIndex`.
2. **The two readers reach different page sets** — the requirement is one-directional
   (every generator page reachable here; not the converse), with the gap enumerated.
3. **Asset URLs are absolute with a `{{COURSEURL}}` hole** — filled differently by each
   consumer; only a real browser request exposes a wrong fill.

`docs/the-browser.md` has the long version of all three. It describes the previous version's
code where it must; the findings and the build-step/gate lessons carry over unchanged.

## The build step, and what it costs

Rungs 1 to 3 ran TypeScript straight through Node: no bundler, no config, and everything
under `src/` was source. A `.svelte` file is not JavaScript, so that ends here.

The cost is not compile time. It is that **`src/` now contains output** — `.svelte-kit/`,
`build/`, and the course in `static/` — and three separate configurations had to learn the
distinction: `.gitignore`, `.dependency-cruiser.cjs` and `tests/architecture/packages.test.ts`.
Before the exclusion, `check:layers` cruised the server bundle and correctly reported
`async_hooks` in it.

## The gate the browser brings

```js
{
  name: "the-browser-touches-no-file-system",
  from: { path: "^src/reading/reader/" },
  to: { path: "^src/(authoring|format/rules|reading/static)/" }
}
```

`node:fs` does not exist in a browser, so the three packages that read, write and walk folders
are out of reach — and so is `node:` itself, which is the second rule.

One smaller honesty note: the reader's Tailwind/Skeleton dependencies are consumed from CSS
(`@import`, `@plugin`), which knip cannot see, so `knip.json` ignores those five names for
the reader workspace explicitly. The e2e computed‑style test is the real guard there — if the
CSS pipeline breaks, knip stays silent and the browser goes red.

**This is only enforceable because `format/` was kept clean from rung 1.** `@tutors/model` and
`@tutors/types` have no `node:` import between them — not luck, but `format-imports-only-format`
finally being spent. The architecture test asserts it from both sides: those two are clean,
and `gen`, `static` and `rules` are not.

Prove it fires, which takes ten seconds:

```bash
echo 'import { parseCourse } from "@tutors/gen";' >> src/packages/svelte/ui-components/src/learning-objects/structure/Composite.svelte
pnpm check:layers
#   error the-browser-touches-no-file-system: … → src/authoring/gen/index.ts
#   error reading-knows-no-folders:           … → src/authoring/gen/index.ts
```

## Four tiers, and what each one owns

| tier | runs | would catch |
|---|---|---|
| `tests/unit` | a function | the wrong answer |
| `tests/component` | one component in happy-dom | the wrong markup |
| `tests/bdd` | the app shell in happy-dom | the requirement unmet |
| `tests/e2e` | the shipped build in Chromium | everything *between* the parts — including unapplied CSS |

The e2e tier is slower than everything else put together, so it stays short — but on this
rung it owns one claim no other tier can make: that Skeleton/Tailwind classes on the home
page resolve to real styles in the shipped build.

Two mechanical details worth stealing, because both cost an hour to find:

- **`afterEach(cleanup)` silently breaks every Gherkin scenario.** vitest-cucumber runs each
  step as its own `test`, so the DOM rendered in `When` is gone before `Then` looks at it.
  Component tests clean up per test; the steps file cleans up per *scenario*.
- **Wait for something positive.** Waiting for the loading message to disappear passes
  instantly — the `$effect` that starts the fetch has not run when `render` returns, so
  not-yet and finished look identical. Wait for the course, or for the error.

## Deliberately crude, and which rung fixes it

| What | Why it is like that | Fixed on |
|---|---|---|
| cards navigate nowhere | there is only the `/` route; the dead end is the rung's stated tension | 5 — typed routes for every static kind |
| shell/navigator built inside the reader | enough shell to hang a home page on; the real ones are packages | 5 — lifted `ui-navigators` replaces them |
| no component framework beyond the shell | the three mono layers (primitives/navigators/components) lift together, trimmed | 5 |
| theme/settings switching | all three Skeleton themes are imported but nothing switches them; `@tutors/themes` not yet lifted | 6 — theming, settings, tree, calendar |
| `{@html}` with no sanitiser | exactly the shape of an XSS hole, safe only because we built the course | 7 — when other people supply content |
| `quiz`, `notebook`, `whiteboard` missing | they need live state and an account first | 8 |

## Exercises

1. **Break the browser gate.** Import `@tutors/static` from a component and run
   `pnpm check:layers`. Then import `node:path` instead. Two rules, two different messages —
   which one would have helped you more?
2. **Break the styling silently.** Delete one `@source` directive from `app.css`. Watch the
   unit and component tiers stay green and the e2e tier go red. What does that tell you about
   where this class of bug *can* be caught?
3. **Fix `lo.route` and watch the measurement fail.** Give `unit` a path segment in the
   generator, run the route-measurement test, and read what it says. Then run
   `pnpm test:contract` and see what else you just changed.
4. **Write the requirement rung 5 must satisfy.** The home cards go nowhere. Write the Rule
   ("every card on the course home page shall lead to its learning object") as a failing
   scenario now, so rung 5 starts from a red test with the right shape.
5. **Count the a11y violations early.** `tests/a11y/` arrives on rung 6, with the a11y themes.
   Put `axe-core` into one component test now and count what the shell violates today.

## What is still not here

| Missing | Because |
|---|---|
| navigation beyond `/`, the component framework | rung 5. Typed routes per kind, mono `ui/*` lifted and trimmed |
| theming/settings switching, course tree, calendar | rung 6. `@tutors/themes` + switchers; tree + calendar navigators; the course fully rendered |
| i18n, a server, an account, a database | rung 7. This is a static site with no back end at all |
| `quiz`, `notebook`, `whiteboard` | rung 8, with the live machinery they need |
| the EARS audit over these Rules | rung 9, with the rest of the gates about gates |
