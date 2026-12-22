---
icon:
  type: mdi:package-variant-closed-check
  color: 245D91
---

# Build once, ship that

Once a project has a build step, there are two things that could be called "the program": the
source you edit, and the files the build writes. Users only ever get the second. A build artefact is
that output, kept as a single, named, unchanging thing: an archive, a container image, a package.
The release idea for rung 4 is about treating it that way.

## Why build only once

If you rebuild for each stage (once to test, again to stage, again to release), each build can
differ. A dependency range resolves to a newer version, a tool behaves differently on another
machine, an environment variable is set in one place and not another. Then the thing you tested is
not the thing you shipped, and a test result says nothing about production.

The remedy is old and simple: build once, give the result an identity, and promote that same
artefact through every later stage. Configuration that differs between environments is supplied
when the artefact runs, not baked in by rebuilding it.

## Identity: a version and a manifest

An artefact needs two kinds of identity.

- **A version**, so people can name it, compare it and report against it. It should appear in one
  place a person can see, so nobody has to guess which build they are looking at.
- **A manifest**: a list of every file in the artefact with a cryptographic hash of its contents.
  With it, anyone can check that what they received is exactly what was built and tested, file by
  file. A single changed byte gives a different hash.

## Where rung 4 stands

Rung 4 already tests the built reader rather than the dev server: Playwright's `webServer` runs
`pnpm build:reader` and serves `src/apps/reader/build/` before any browser test starts. What it does
not yet have is the step after: keeping that output as the release.

The ladder's release design gives rung 4 the idea "build once, ship that". The built reader becomes
an archive with a manifest of every file and its hash, and the version is shown in one marked place
in the page. `pnpm release:pack` makes the artefact and `pnpm release:check` checks a release is
ready; `docs/the-release.md` describes both for this rung. Rung 5 takes the next step and runs the
browser tests against the archive itself, served as a visitor would get it.

## Reproducible, which is stronger

Building once avoids the question "do two builds match?" A *reproducible* build answers it: the same
source, tools and inputs always produce bit-for-bit the same output, so anyone can rebuild and check
the hashes. That is harder (timestamps, file ordering and paths all leak in) and is not attempted on
this rung, but the manifest is the first thing it needs.

## Read further

- Jez Humble and David Farley, *Continuous Delivery* (2010): "only build your binaries once" and the
  deployment pipeline.
- The Twelve-Factor App, factor V, "Build, release, run".
- The Reproducible Builds project, reproducible-builds.org.
