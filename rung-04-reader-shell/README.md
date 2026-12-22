# Rung 4 — Skeleton, a shell, and the course home page

Rung 4 is the first browser rung. A SvelteKit reader fetches `tutors.json` over HTTP and renders a course home page using Skeleton, Tailwind and the small set of Tutors UI components that page needs. It can load different courses. Cards do not navigate until rung 5.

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

The fixture course is the default: `/` always redirects to `/course/demo-course?course=%2Ftutors.json`, the copy of the fixture that `pnpm dev` puts in the reader's `static/` folder. A `?course=` on `/` itself is dropped by that redirect.

To point the reader at another published course, open a course page and pass the URL of its `tutors.json` document in `?course=`. When `?course=` is present, the course id in the path is only a placeholder:

```text
http://localhost:5173/course/demo-course?course=https%3A%2F%2Fexample.org%2Fcourse%2Ftutors.json
```

Without `?course=`, the course id in the path names the course: a bare id such as `/course/reference-course` reads `https://reference-course.netlify.app/tutors.json`, and a host name reads that host's `tutors.json`.

The course host must allow browser requests from the reader's origin (CORS). Asset URLs resolve from the fetched document, so images and other resources stay on the course host. Nothing is configured at build time on this rung: the course is always chosen by the URL.

## Learn

`learn/` is a small Tutors course about this rung: what it adds and why, a tour of the code, and the ideas behind it (client, server and static rendering; build tools; component frameworks and design systems; build artefacts). `pnpm learn:build` builds it with this rung's own `tutors`, into `learn/json/tutors.json` and the website `learn/html/`, both git-ignored. `pnpm learn` does the same, then opens the course in this rung's reader. On this rung the reader shows only the course home page and its cards do not navigate, so read the rest in `learn/html/`. `tests/unit/learn.test.ts` holds that it builds and validates.

## Rung 4 source layout

```text
src/
├─ apps/
│  ├─ cli/                         CLI composition root
│  └─ reader/                      SvelteKit course home page
├─ course/
│  ├─ model/ · types/ · rules/     shared course model and contract
│  └─ generator/
│     ├─ authoring/                course folders → Course and tutors.json
│     └─ site/                     Course → static HTML
├─ services/
│  └─ course/                      fetch and prepare tutors.json for the reader
└─ ui/
   ├─ components/ · navigation/ · primitives/
   └─ themes/                      Skeleton and Tutors theme styles
```

The reader consumes the course service and UI packages. The CLI composes the course model, rules and generator. Browser-safe package checks keep the file-system generator away from the reader.

## Release it

As on rungs 1 to 3: one version, at the root, a `CHANGELOG.md`, and three scripts. What is new is
that the rung ships a build. `release:pack` builds the reader once with `pnpm build:reader`,
checks that build, and packs those same files:

```bash
pnpm release:check    # pnpm check, then: version, changelog, licence, privacy, and is the bump big enough?
pnpm release:pack     # the demo site, the schema, the built reader with its manifest, notes and SHA256SUMS
pnpm release:record   # after a release, on its tag: write reports/released/ and commit it
```

The reader's archive comes with a manifest of every file in it, its size and its SHA-256. The
build is the same bytes every time, because SvelteKit is told what to call it instead of naming
it after the clock. The footer shows the version, `Tutors v:1.0.0`, read from the root
`package.json` at build time, in the one element marked `data-tutors-build="version"`. Only that
component may use the version, no page may carry it anywhere else, and `release:pack` refuses a
build that breaks either rule. The
details are in [docs/the-release.md](docs/the-release.md).

**Exercise.** On a branch, add `<span>{APP_VERSION}</span>` beside the course title in
`src/ui/navigation/src/MainNavigator.svelte` and run `pnpm release:pack`. It refuses, and names the
file. Then put it back, change the `<title>` in `src/apps/reader/src/app.html` to end with the
version, and pack again. The version in the header would be useful to someone filing a bug from
a screenshot; what would it cost someone comparing the builds of two releases? Discard the branch
when you are done.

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
- **Rungs 5–10:** add typed learning-object routes, broader UI and services, platform capabilities, quality tooling, and the remaining applications and operations.

For the detailed staged plan and each rung's boundaries, see [docs/the-ladder.md](../docs/the-ladder.md).
