# Rung 6 — The reader adapts to its reader

Rung 6 lets the reader choose how the course looks and reads: a theme, light or dark, a code style, a reading width and one of six languages, each kept in the browser and read back on the next visit. It adds the mono-repo's course navigation column, with a lab's steps, the course tree, the course's own calendar and search, and the walls are linked at last. Every kind of page is checked with axe in light, dark and high contrast, and the tree, menus, sidebar and calendar by keyboard. See [docs/the-preferences.md](docs/the-preferences.md); the routes from rung 5 are in [docs/the-routes.md](docs/the-routes.md).

Architecture, with C4 and sequence diagrams, the workspace rules and the design decisions: [docs/architecture.md](docs/architecture.md).

## Ladder status

| Rung | Focus | Status |
|---|---|---|
| 1 | Course folders become a static website | Completed |
| 2 | `tutors.json` contract and course validation | Completed |
| 3 | Workspace packages and dependency boundaries | Completed |
| 4 | Skeleton reader and course home page | Completed |
| 5 | Typed routes for learning-object cards | Completed |
| 6 | Themes, settings, course tree and calendar | Completed |
| 7 | Account, server and database | Completed |
| 8 | Live and dynamic learning objects | Completed |
| 9 | Quality gates and assurance checks | Completed |
| 10 | Complete Tutors system in the target structure | Completed |

## Run the reader

```bash
pnpm install
pnpm dev                   # build the fixture course, then serve on :5173
pnpm check                 # type, architecture, dead-code and test checks
```

Preferences (the button at the top right) sets the theme, light or dark, the code style and the language. The reading width is beside each lab and note. Search opens with the button, Ctrl+K or `/`; the Resources page in the navigation column searches with type filters and links each wall.

The minimal fixture course is the default; `/` opens it at `/course/localhost:5173`. To open another published course, pass the URL of its `tutors.json` document:

```text
http://localhost:5173/?course=https%3A%2F%2Fexample.org%2Fcourse%2Ftutors.json
http://localhost:5173/?course=/demo-course/tutors.json     the demo fixture, served beside the reader
```

The reader loads the course and moves to the course's own URL, `/course/example.org%2Fcourse`. From there the course id is part of every link, so a reader can follow cards, reload any page or share its URL and stay in that course. An id alone means https, except for `localhost` or an IP address.

The course host must allow browser requests from the reader's origin (CORS). Asset URLs resolve against the course's own address, so images and other resources stay on the course host.

```bash
pnpm test:e2e              # build, serve and drive the reader in Chromium
```

## Learn

[`learn/`](learn/) is a small Tutors course about this rung: what it adds and why, then the ideas behind it (design tokens and theming, internationalisation, accessibility, and stored state that outlives a release). `pnpm learn:build` builds it with the rung's own `tutors` into `learn/html/` and `learn/json/`, which git ignores, and validates it. `pnpm learn` does the same, then opens the course in this rung's reader. `tests/unit/learn.test.ts` holds that it keeps building and validating.

## Rung 6 source layout

```text
src/
├─ apps/
│  ├─ cli/                         CLI composition root
│  └─ reader/                      SvelteKit reader: a typed route per kind of page
├─ course/
│  ├─ model/ · types/ · rules/     shared course model and contract
│  └─ generator/
│     ├─ authoring/                course folders → Course and tutors.json
│     └─ site/                     Course → static HTML
├─ platform/
│  ├─ i18n/                        message catalogues in six languages, and `t()`
│  └─ runes/                       the current course, page and lab step, shared across the UI
├─ services/
│  └─ course/                      load, look up and convert course pages; markdown, Marp, Mermaid, code styles
└─ ui/
   ├─ accessibility/               focus trap, announcements, reduced motion
   ├─ components/src/
   │  └─ content/ · layout/ · structure/
   ├─ navigation/                  shell, top bar, course navigation, Preferences, tree, calendar, search
   ├─ primitives/                  icons, images, menus, sidebars, the course tree view, sanitize
   └─ themes/                      theme service, icon set, type colours and theme stylesheets
```

The reader composes the course service and the UI packages. UI imports point one way, components → navigation → primitives → themes and accessibility, and nothing under `services/` or `platform/` imports UI; dependency-cruiser enforces each arrow. That is why the reader, not the course service, registers a course's companion icons with the theme service, where the mono-repo's course service imports the themes to do it. The CLI composes the course model, rules and generator. Browser-safe package checks keep the file-system generator away from the reader.

## Release it

As on rung 5: one version, at the root, a `CHANGELOG.md`, the reader built once and shipped as an
archive with a manifest, and the browser tests run against that archive. What is new is what a
student's browser keeps. A preference stored by one release is read by the next, so the stored
keys, the values each accepts, and the message keys are now part of what the version promises:

```bash
pnpm release:check    # pnpm check, then: version, changelog, licence, privacy, the bump, and the gates
pnpm release:pack     # the demo site, the schema, the built reader with its manifest, notes and SHA256SUMS
pnpm release:verify   # the browser tests, axe included, against the reader's archive
pnpm release:record   # after a release, on its tag: write reports/released/ and commit it
```

`tools/release/stored.ts` reads each preference's values from the code that defines them (the
theme service's themes, modes and card styles, the code styles, the supported languages) and
finds every key the source stores, so a new one cannot slip past the contract. A key or a value
removed needs a major release, one added a minor; so does a message key. A test starts the reader
on every value the last release recorded and checks that each one it still accepts comes back.
Before a first release it reads `tests/upgrade/preferences.json`, written by the real store.

`release:check` also runs, by name, the test that every language has every message and the
compiler's accessibility checks, and refuses unless both ran and passed: `pnpm check` stops a
failing test, not a missing one. axe needs a browser, so it runs in `release:verify`, which
refuses unless the axe tests ran. The details are in [docs/the-release.md](docs/the-release.md).

**Exercise.** On a branch, run `pnpm release:record`, then set the version to 1.1.0 with a
changelog section to match. In `src/ui/themes/src/services/themes.svelte.ts`, rename the "rose"
theme to "rosewood" and run `node tools/release/check.ts`. What happens to a student who chose
rose yesterday? Run `pnpm exec vitest run tests/bdd/steps/developer/upgrade.steps.ts` and see
why it still passes. Now make `initDisplay` read the card style with
`JSON.parse(localStorage.cardStyle)` and run the upgrade test again. Discard the branch when you
are done.

## Rung 10 is the target

The ladder uses the final source areas from the beginning and introduces their packages as each rung needs them. Rung 10 expands the same shape into the complete Tutors system:

```text
src/
├─ apps/
│  ├─ cli/npm/tutors/              unified CLI npm wrapper
│  └─ reader/ · catalogue/ · validator/ · live/ · time/
├─ course/
│  ├─ creation/ · model/ · quiz/ · rules/ · types/
│  └─ generator/
│     ├─ tutors/ · tutors-lite/
├─ ui/
│  ├─ accessibility/ · navigation/ · primitives/ · themes/ · tours/
│  └─ components/src/
│     └─ content/ · layout/ · structure/ · time/ · validation/
├─ services/
│  ├─ community/                   realtime/ · realtime-supabase/
│  ├─ course/ · data/ · time/
│  └─ identity/                    connect/ · sveltekit/
└─ platform/
   ├─ app-config/ · identity/ · i18n/ · logger/ · metrics/
   └─ privacy/ · rbac/ · runes/ · runtime/
```

The repository-level structure grows with the product and its quality gates:

```text
.
├─ src/                             applications, course, UI, services and platform
├─ tests/                           unit, component, integration, BDD, browser and quality checks
├─ reports/                         generated API surfaces, baselines and check reports
├─ tools/                           generators and developer/check scripts
├─ operate/                         deployment and operational configuration
└─ docs/                            ladder plan, architecture and contributor guidance
```

`course/` groups course types, rules, authoring and generation. `ui/` contains browser-facing components and visual systems. `services/` owns feature and integration services; `platform/` holds shared runtime capabilities; `apps/` contains executable entry points. The later rungs add to these areas rather than teaching a temporary folder structure.

## How the ladder gets there

- **Rung 1:** `apps/cli` and `course/{model,generator}`; generate a static website.
- **Rung 2:** add `course/types` and `course/rules`; publish and validate `tutors.json`.
- **Rung 3:** make those course areas and the CLI workspace packages with explicit dependency boundaries.
- **Rung 4:** add the reader, course service and the UI pieces needed for its home page.
- **Rung 5:** add typed learning-object routes, the three UI layers and `platform/runes`.
- **Rung 6:** add `ui/themes`, `ui/accessibility` and `platform/i18n`; preferences, six languages, the course navigation column, tree, calendar and search.
- **Rungs 7–10:** add accounts and data, live learning objects, quality tooling, and the remaining applications and operations, among them `services/time`.

For the detailed staged plan and each rung's boundaries, see [docs/the-ladder.md](../docs/the-ladder.md).
