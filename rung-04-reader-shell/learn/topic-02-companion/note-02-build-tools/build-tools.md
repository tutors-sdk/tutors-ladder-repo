---
icon:
  type: mdi:hammer-wrench
  color: 245D91
---

# Build tools and bundlers

Rungs 1 to 3 had no build step. Node 24 strips TypeScript's types as it loads a file, so
`node src/apps/cli/main.ts` runs the source as written, and the workspace packages point their
`exports` straight at `.ts` files. Rung 4 cannot do that, and the reasons are worth knowing.

## Why a browser needs a build

A browser runs JavaScript, HTML and CSS. It does not run a `.svelte` file, it does not read
TypeScript, and it cannot resolve a bare import such as `@tutors/model` to a folder on your disk.
Something has to turn source into files a browser understands. That something is a build tool, and
it usually does four jobs:

1. **Resolve.** Follow every import from the entry points, through workspace packages and
   `node_modules`, and work out the whole graph of modules the application needs.
2. **Transform.** Compile each module into plain JavaScript or CSS: the Svelte compiler turns a
   component into JavaScript; TypeScript loses its types; Tailwind reads the class names used in the
   source and generates only the CSS for them.
3. **Bundle.** Join modules into a small number of files, split them so a page loads only what it
   needs, and drop code nothing reaches ("tree shaking").
4. **Emit.** Write the result with content hashes in the file names, so a browser can cache a file
   for ever and a changed file gets a new name.

A *bundler* is the part that does the joining. Webpack, Rollup, esbuild and Parcel are bundlers;
Vite is a build tool built around them.

## Two programs: the dev server and the build

Vite runs differently in development and in production. `vite dev` serves source modules to the
browser on demand, transforming each one as it is asked for, and replaces a changed module in the
running page without a reload. `vite build` does the full resolve, transform, bundle and emit, and
writes a folder of static files.

They are different programs with different failure modes. A missing file, a module that does not
parse when bundled, or CSS that the production pass did not generate can be invisible in
development. That is why `playwright.config.ts` runs `pnpm build:reader` and `pnpm preview` before
the browser tests, rather than pointing them at the dev server.

## What the build cost rung 4

The surprise is not compile time. It is that `src/` now contains output: SvelteKit's generated
`.svelte-kit/`, the shipped `build/` and the course copied into `static/`, all under
`src/apps/reader/`. Every tool that reads `src/` had to be told which files are source:
`.gitignore`, the `exclude` in `.dependency-cruiser.cjs`, and the `GENERATED` pattern in
`tests/architecture/packages.test.ts`.

There is one more line worth reading in `src/apps/reader/vite.config.ts`:
`ssr: { noExternal: [/^@tutors\//] }`. The workspace packages ship uncompiled TypeScript and Svelte,
so Vite must bundle them rather than expect them to arrive already built. The no-build decision of
rung 3 and the build of rung 4 meet in that line.

## When to add a build step

A build step is a cost: configuration, a second program to keep working, output to keep out of
version control, and a gap between what you edit and what runs. Add one when the platform cannot run
your source as written, as here, and not before. Rungs 1 to 3 show how far you can get without one.

## Read further

- The Vite documentation, especially "Why Vite" and "Building for Production".
- MDN Web Docs, "JavaScript modules": what the browser itself can resolve and load.
- The Svelte documentation on how components are compiled.
