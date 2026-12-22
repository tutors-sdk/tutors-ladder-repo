---
icon:
  type: mdi:map-marker-path
  color: 245D91
---

# A tour of the code

A reading order for an afternoon. Paths are relative to the rung folder.

## Run it first

```bash
pnpm install
pnpm dev              # builds the minimal fixture course into static/, serves on :5173
pnpm check            # types, layers, dead code and the Vitest suites
pnpm test:e2e         # builds the reader, serves the build, drives Chromium
pnpm learn:build      # builds this course with the rung's own tutors program
pnpm learn            # the same, then opens its home page in the reader
```

Open `http://localhost:5173/`. It redirects to `/course/demo-course?course=%2Ftutors.json`: the
course id in the path is a placeholder, and `?course=` names the document to fetch.

## Read in this order

1. **`tools/build-reader-course.ts`.** A short file that makes the seam visible: build a fixture
   with `buildJson` and copy `json/` into the reader's `static/` folder.
2. **`src/apps/reader/vite.config.ts` and `src/apps/reader/src/routes/+layout.ts`.** The build
   step and the decision to render in the browser: the static adapter with a `200.html` fallback,
   and `ssr = false`. The comments say why.
3. **`src/apps/reader/src/routes/+page.ts`, then
   `src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.ts`.** The redirect, and the
   `load` function that turns the URL into a course by calling the course service.
4. **`src/services/course/src/course/services/course.svelte.ts`.** `CourseService`: fetch,
   cache by course id, and decorate with `decorateCourseTree` from `@tutors/model`, which fills
   the `{{COURSEURL}}` hole and builds the indexes.
5. **`src/apps/reader/src/routes/(course-reader)/+layout.svelte`**, then the components it reaches:
   `src/ui/navigation/src/TutorsShell.svelte`,
   `src/ui/components/src/learning-objects/structure/Composite.svelte`,
   `src/ui/components/src/learning-objects/layout/Card.svelte` and
   `src/ui/primitives/src/components/Image.svelte`.
6. **`src/apps/reader/src/app.css`.** How Tailwind, Skeleton and the mono theme in
   `src/ui/themes/mono/` become one stylesheet.
7. **`.dependency-cruiser.cjs` and `tests/architecture/packages.test.ts`.** The browser rules,
   stated from both sides.

## Then the tests, one tier at a time

| Tier | Where | What it would catch |
|---|---|---|
| Unit | `tests/unit/` | the wrong answer from a function |
| Component | `tests/component/home.test.ts` | the wrong markup from one component |
| Requirements | `tests/bdd/features/home.feature` and `tests/bdd/steps/home.steps.ts` | Rules 0014 to 0016 unmet |
| End to end | `tests/e2e/home.spec.ts` | anything between the parts |

Notice that the end-to-end tests assert on computed style and on pictures that really loaded, not
on markup. An unstyled page has perfectly good markup.

## Try this

Run `pnpm generate:reader-course demo-course` and reload the page: the reader now shows the demo
course, and nothing in the reader changed. Then read the "Deliberately crude" section at the end of
`docs/the-browser.md` and pick one item to follow into rung 5.
