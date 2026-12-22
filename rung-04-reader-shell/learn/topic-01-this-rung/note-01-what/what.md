---
icon:
  type: mdi:package-variant-plus
  color: 246F78
---

# What rung 4 adds

Rung 4 is the first rung with a browser in it. Beside the `tutors` command of rungs 1 to 3 sits a
second application, `@tutors/reader`, which fetches a course's `tutors.json` over HTTP and draws
the course home page: the course title and picture, a card for each topic and learning object, and
a panel for each unit. The cards deliberately lead nowhere. Navigation is rung 5's.

## The new packages

Every package appears at the path it will have on rung 10, so nothing here is moved later.

| Path | Package | What it does |
|---|---|---|
| `src/apps/reader/` | `@tutors/reader` | The SvelteKit application: routes, the stylesheet entry point, the build configuration |
| `src/services/course/` | `@tutors/course` | Fetches, caches and decorates `tutors.json` for the browser |
| `src/ui/primitives/` | `@tutors/ui-primitives` | `Icon` and `Image` |
| `src/ui/navigation/` | `@tutors/ui-navigators` | `TutorsShell` and `MainNavigator`: header, landmarks, footer |
| `src/ui/components/` | `@tutors/ui-components` | `Composite`, `UnitPanel` and `Card`: the home page itself |
| `src/ui/themes/mono/` | (a folder of CSS) | The stylesheets that give the mono-repo's look |

Those are the seven components the home page needs, lifted from the mono-repo and trimmed. The CLI
packages from rung 3 (`@tutors/cli`, `@tutors/gen`, `@tutors/model`, `@tutors/types`,
`@tutors/rules`) are unchanged in what they do.

## The tool between the two halves

`tools/build-reader-course.ts` runs `tutors build` on a fixture course from `tests/fixtures/` and
copies the result into `src/apps/reader/static/`, where Vite serves it as if it had been
published. The author's side writes a file and the reader's side fetches it. Nothing else passes
between them.

## The first build step

A `.svelte` file is not JavaScript, so the reader cannot run straight through Node as the CLI does.
`src/apps/reader/vite.config.ts` wires Vite, the Tailwind plugin and SvelteKit with its static
adapter. `pnpm build:reader` writes the finished site to `src/apps/reader/build/`. For the first
time on the ladder, not everything under `src/` is source: `.svelte-kit/`, `build/` and `static/`
are generated, and `.gitignore`, `.dependency-cruiser.cjs` and `tests/architecture/packages.test.ts`
each say so.

## New rules and new tests

- Two dependency-cruiser rules keep browser code away from the file system:
  `browser-packages-do-not-import-generator` and `browser-packages-use-no-node-builtin`.
  `only-cli-composes` becomes `only-apps-compose`, because there are now two applications.
- A `component` Vitest project renders Svelte components in happy-dom
  (`tests/component/home.test.ts`).
- Rules 0014 to 0016 in `tests/bdd/features/home.feature` state the home page's requirements.
- Three Playwright tests in `tests/e2e/home.spec.ts` drive the built reader in Chromium, run
  separately with `pnpm test:e2e`.
- `tests/unit/route-measurement.test.ts` measures a defect in the format that the reader found:
  `lo.route` is not unique.

The full picture, with C4 and sequence diagrams, is in `docs/architecture.md`; the story of what
the second reader found is in `docs/the-browser.md`.
