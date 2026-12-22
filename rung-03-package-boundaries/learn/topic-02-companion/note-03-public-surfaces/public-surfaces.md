---
icon:
  type: mdi:door
  color: "#00979b"
---

# Public surfaces

A package's public surface is everything another package can import from it. Every name on it is
a promise, whether or not anyone meant to make one.

## Depends on, and offers

A `package.json` says what a package depends on. Nothing in it says what the package offers. So
the offer tends to grow by accident: someone adds `export` to a helper so a test can use it, and a
private detail is now something other code can build on. Removing it later breaks that code.

The observation has a name. **Hyrum's Law**, from *Software Engineering at Google*, says that with
enough users of an interface, every observable behaviour of it will be depended on by somebody,
whatever the documentation promises. The practical lesson is to keep the surface small and to
widen it only on purpose.

## One door: the `exports` field

Node's `exports` field in `package.json` declares a package's entry points. Anything not listed
cannot be imported from outside, and Node reports `ERR_PACKAGE_PATH_NOT_EXPORTED`. Every rung 3
package lists exactly one:

```json
"exports": { ".": "./index.ts" }
```

Without it, a consumer can import any file by path, and is then tied to a file name the package's
author never agreed to keep. With it, the entry point is the whole surface. Renaming
`src/course/rules/tree.ts` breaks nobody, because nobody outside could import it.

A single entry point also has a cost. A test that needs an internal must reach it through the
entry point, so the export becomes visible. Rung 3 accepts that: `@tutors/gen` exports
`findLastMatchingString` for one unit test, and the export is recorded where a reviewer can see
it.

## Make the surface an artefact

`tools/api-surface.ts` uses the TypeScript compiler to list every export of each entry point,
with its type, and writes them to `reports/api-surface.md`. The file is committed, and
`tests/architecture/packages.test.ts` fails when the code and the file disagree, with a message
to run `pnpm generate:api-surface` and read the diff.

The effect is that widening a surface becomes a visible change. A new export appears as a new
line in a pull request, where somebody can ask whether it should be there. This is the third time
the ladder uses the same pattern (generate, commit, gate) after rung 2's JSON schema and golden
`tutors.json`. Microsoft's API Extractor does the same job for published TypeScript libraries,
with one report file per package, and the real Tutors repository keeps one report per package
under `etc/`.

The report also found something on its first run. `@tutors/model` showed 85 exports, most of
them `@tutors/types` passing through one `export *`. Re-exporting a dependency makes its surface
yours: consumers can reach the same names two ways, and both become promises. Removing the line
took the model to 65.

## Surfaces and versions

Once the surface is written down, a change to it can be classified. Removing or changing an
export is incompatible; adding one is compatible. That is the language of semantic versioning,
and rung 3's release idea builds on it: the next note explains how the surface report can feed
the decision about which version number comes next.

## Read further

- Titus Winters, Tom Manshreck and Hyrum Wright (eds.), *Software Engineering at Google*
  (O'Reilly, 2020): Hyrum's Law, and why interfaces are hard to change.
- The Node.js documentation, "Modules: Packages", section on package entry points and `exports`.
- The API Extractor documentation (api-extractor.com): API reports for TypeScript packages.
