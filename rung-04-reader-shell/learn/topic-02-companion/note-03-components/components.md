---
icon:
  type: mdi:view-grid-outline
  color: 245D91
---

# Component frameworks and design systems

The reader's home page is drawn by seven components and styled by Tailwind, Skeleton and a small
set of Tutors stylesheets. Each of those is an answer to a different question.

## What a component framework gives you

A component is a function from inputs (its props) to a piece of interface, with any state it needs
kept inside it. A component framework lets you write such pieces once, compose them into pages, and
keeps the page in step with the data as it changes. React, Vue, Angular and Svelte are the common
examples.

Svelte, which Tutors uses, does most of its work at build time: the compiler turns each `.svelte`
file into plain JavaScript that updates the page directly. Svelte 5 marks reactive state with
*runes* such as `$state` and `$props`. SvelteKit is the application framework around Svelte: it
owns routing, the `load` functions that fetch a page's data, and how the result is built and served.

## Layers of components

The rung puts its components in three packages, each depending only on the one below:

- **Primitives** (`@tutors/ui-primitives`): `Icon` and `Image`, which know nothing of courses beyond
  a learning object's picture or icon.
- **Navigation** (`@tutors/ui-navigators`): `TutorsShell` and `MainNavigator`, the frame of every
  page.
- **Components** (`@tutors/ui-components`): `Composite`, `UnitPanel` and `Card`, which lay out a
  course.

The layers are not decoration. A primitive that imports a course component would make the
primitive impossible to reuse, and the package manifests and dependency rules make that mistake
visible.

## Keep the framework's part small

The reader keeps the code only SvelteKit can run, the route `load` functions, as small as it can.
The course service does the fetching and decorating; `Composite.svelte` is handed a finished course
and can be mounted on its own. That is what lets `tests/component/home.test.ts` render the home page
in happy-dom without a router or a network. A good habit with any framework: the part only the
framework can run should be thin, and the part that is yours should be testable without it.

## What a design system gives you

A design system is the agreed set of decisions behind an interface: *tokens* (named colours, sizes,
spacing, type), components built from them, and the rules for using both. It is what makes two
pages built by different people look like one product.

On this rung the layers are visible in `src/apps/reader/src/app.css`:

- **Tailwind CSS** supplies utility classes and generates only the CSS the source uses.
- **Skeleton** builds on Tailwind with themes and component styles; three of its themes are
  imported, and `app.html` fixes one as the default until rung 6 makes them switchable.
- **`src/ui/themes/mono/`** holds the Tutors tokens and component styles, such as
  `paper-tokens.css`, which names colours like `--brand` and `--ink` once for everything else to use.

## Why styles need their own test

A class name that generates no CSS is invisible to every test that reads markup: the markup is
right, the class is right, and the page is unstyled. Only a real browser applying real CSS can see
it. That is why one of the three tests in `tests/e2e/home.spec.ts` checks that Skeleton's styles
actually reach the page, by reading computed style.

## Read further

- Brad Frost, *Atomic Design* (2016): components built up from small, general pieces.
- The Svelte and SvelteKit documentation, at svelte.dev.
- The Tailwind CSS documentation, and the Skeleton documentation at skeleton.dev.
