---
icon:
  type: mdi:layers-outline
  color: "#53a878"
---

# Component layers and shared page state

A user interface grows by accretion, and without a rule about who may use whom it becomes a web where every change touches everything. Rung 5 brings in the rule the mono-repo uses: three layers of components, imports that point one way, and a small store of page state that sits below them all.

## Why layer components at all

A layer is a set of modules that may depend on the layers below it and never on those above. The benefit is the same as in any layered architecture: you can change a higher layer without fear for the lower ones, you can read a lower layer without knowing the higher ones exist, and you can reuse a lower layer somewhere new. The cost is that some things must be passed down or lifted out rather than reached for.

The reader's layers are, from the bottom:

- **Primitives** (`src/ui/primitives/`): pieces with no opinion about courses as a whole. An icon, an image with a fallback, an error page, and `sanitize`.
- **Navigation** (`src/ui/navigation/`): the frame around a page. The shell, the top bar, the breadcrumbs and the footer.
- **Components** (`src/ui/components/src/`): what a page is made of, split into `content/` (a note, a lab, a talk, a video), `layout/` (cards, panels, units, walls) and `structure/` (the composite page and the context around a learning object).

Components may use navigation and primitives, and navigation may use primitives. Below all three sit the course service (`src/services/course/`) and the shared state (`src/platform/runes/`), and neither may import any UI.

## A rule nobody checks is a comment

Layers decay unless something refuses the wrong import. Rung 5 states each arrow as a dependency-cruiser rule in `.dependency-cruiser.cjs`, such as `navigation-imports-no-components` and `services-import-no-ui`, and `pnpm check:layers` fails on a breach. Rung 5's own documents record a lesson here: on rung 4 the cruiser could not resolve imports that went through a package's `exports` map, so a rule about where such an import pointed could never fire. Rung 5 configures the resolution and adds a rule that an unresolvable `@tutors/` import is itself an error. An architecture test should be shown to fail before it is trusted to pass.

## State the whole page shares

The breadcrumbs and the shell need to know the current course and the current page. They sit far from the route that loaded them, inside the layout. Passing the values down as props would thread them through every component in between, most of which have no use for them. This is often called prop drilling.

The usual answer is a small shared store that any component can read and a loader can write. Svelte 5 expresses this with runes: `$state` makes a value reactive, and putting it in a `.svelte.ts` module makes it shared by everything that imports the module. `src/platform/runes/src/index.svelte.ts` holds four such values: `currentCourse`, `currentLo`, `currentLabStepIndex` and `courseProtocol`. The course service sets `currentLo` as it reads a page, and the navigation draws from it.

Shared state has a price. Anything can write it, so the rule of thumb is to keep it small, say plainly who writes each value, and keep it at the bottom of the stack where it can depend on nothing above. That is why it is a `platform/` package with its own dependency rule, `platform-imports-no-services-ui-or-apps`, and not a file inside the UI.

## Read further

- Robert C. Martin, *Clean Architecture*, Prentice Hall, 2017: the dependency rule and component principles.
- Brad Frost, *Atomic Design*, 2016: one well-known way to layer interface components.
- The Svelte documentation, "Runes", especially `$state` and sharing state across modules.
- The dependency-cruiser documentation on rules and configuration.
