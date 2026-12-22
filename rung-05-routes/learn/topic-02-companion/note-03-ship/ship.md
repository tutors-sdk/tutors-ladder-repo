---
icon:
  type: mdi:package-variant-closed
  color: "#53a878"
---

# Test what you ship

A test proves something about the thing it ran against. If that thing is not what reaches users, the test proves less than it seems to. Rung 5's release idea is to run the browser tests against the built reader, served as a visitor would get it, and not against the development server.

## The source is not the product

During development, `pnpm dev` runs Vite's development server. It compiles each module on request, serves them unbundled, rewrites imports on the fly and reloads the page when a file changes. It is built for speed of editing, and it is a different program from what a visitor meets.

What ships is the output of `pnpm build:reader`: a folder of bundled, minified files written by SvelteKit's static adapter, with a `200.html` fallback so that any path the server does not know still gets the application. Failures live in the gap between the two. A module the development server resolves but the bundler does not; an asset path that works from the source tree but not from the built folder; a route the router knows in development that a plain static server cannot answer; a file left out of the build. None of these shows up in a test that runs against the source.

## Where rung 5 stands today

Rung 5's Playwright tests already go part of the way. `playwright.config.ts` starts the reader with `pnpm build:reader && pnpm preview`, so the eleven browser tests drive a built reader rather than the development server. Its comment says why: the suite tests the thing that ships, because the development server is a different program with different failure modes.

The release idea takes the next step. Rung 4's release idea is "build once, ship that": the built reader becomes an archive with a manifest of every file and its hash. Rung 5 then runs the browser tests against that archive, unpacked and served as a visitor would get it. The files the tests passed on are then the files in the release, byte for byte, and not a second build that ought to be the same.

## Why build once

Jez Humble and David Farley give the reasoning in *Continuous Delivery*: build your binaries only once, and promote the same artefact through every stage. Each rebuild is a chance for something to differ: a dependency resolved again, a clock, an environment variable, a cache. If the artefact you tested is not the artefact you released, you have tested a near relative of your release.

The same idea appears in the Twelve-Factor App's separation of build, release and run: a build produces an artefact, a release combines it with configuration, and nothing changes the code after the build.

## The route list as a release check

Rung 5 is also where the reader's URLs join the release contract. The design has the release compare the reader's list of routes with the one the last release recorded. A route that has gone or changed shape is a major change, and the check refuses a smaller version bump. In the ladder's release work this belongs with `pnpm release:check`, which a rung runs before a tag is made; `pnpm release:pack` makes the artefacts, and `docs/the-release.md` states what the rung promises. Those pieces are being built alongside this course, so read the rung's own `docs/the-release.md` for how they behave.

## Read further

- Jez Humble and David Farley, *Continuous Delivery*, Addison-Wesley, 2010, chapter 5 on the deployment pipeline.
- Adam Wiggins, *The Twelve-Factor App*, factor V, "Build, release, run".
- The Playwright documentation on the `webServer` option.
- The SvelteKit documentation on adapters, and on `adapter-static` in particular.
