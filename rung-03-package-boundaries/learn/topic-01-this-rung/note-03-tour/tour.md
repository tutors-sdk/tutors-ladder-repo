---
icon:
  type: mdi:compass-outline
  color: "#00979b"
---

# A guided tour

A reading order through the rung, and how to run it. Paths are relative to
`rung-03-package-boundaries/`.

## Run it first

```bash
pnpm install
pnpm check                  # types, layers, dead code, then the tests
cat reports/api-surface.md  # everything the five packages offer each other
pnpm learn                  # validates and builds this course into learn/html/
```

## Read the graph from the bottom

Packages are easiest to read in dependency order, from the package that imports nothing upwards.
`tools/api-surface.ts` lists them in that order for the same reason.

1. **`pnpm-workspace.yaml`.** Its one glob, `src/**`, makes every folder under `src/` with a
   `package.json` a package.
2. **`src/course/types/package.json`, then `index.ts`.** No `dependencies` at all. `kinds.ts` and
   `media.ts` are the vocabulary that moved here from the model; `tutors-json.ts` and
   `tutors-json.schema.json` are rung 2's contract.
3. **`src/course/rules/package.json`.** One dependency, `@tutors/types`. Compare it with the
   model's manifest, which lists eleven other packages, most of them for markdown.
4. **`src/course/model/types/index.ts`.** Where the stray `export *` of `@tutors/types` used to be.
5. **`src/course/generator/index.ts`.** Five exports. `findLastMatchingString` is exported only
   because `tests/unit/folder-typing.test.ts` uses it: with one door per package, a test reaches
   an internal through the entry point or not at all, and the export shows up in the report.
6. **`src/apps/cli/package.json` and `tutors.ts`.** The composition root: the only package that
   depends on the generator, the model and the rules together.

## Then read the gates

1. **`tests/architecture/packages.test.ts`.** The header comment names the four failures it
   exists for. Read the two checks that make `package.json` a description rather than a wish:
   every `@tutors/...` import is declared, and every declaration is imported.
2. **`.dependency-cruiser.cjs`.** Seven rules, still written against paths rather than package
   names. `docs/architecture.md` has a table of them in plain words.
3. **`knip.json`.** Note what is switched off: unused exports. `@tutors/model` legitimately exports
   more than this rung uses, and a gate that is wrong about a project teaches people to ignore
   gates.
4. **`tools/api-surface.ts` and `reports/api-surface.md`.** Generate, commit, gate: the same
   pattern as rung 2's schema and golden file.

## Then the requirements

`tests/bdd/features/website.feature` and its step file `tests/bdd/steps/website.steps.ts`, side by
side. The thirteen Rules are worded in EARS form (a trigger, a system, one "shall"), and the step
files bind them by their exact titles.

## Break something

Breaking a boundary teaches more than reading about one. The rung's `README.md` has the commands;
two of them:

```bash
# reach past an entry point
node -e 'import("@tutors/rules/tree.ts")'
#   ERR_PACKAGE_PATH_NOT_EXPORTED

# make the validator import the generator, then run the layer check
echo 'import { generateStaticSite } from "@tutors/gen";' >> src/course/rules/report.ts
pnpm check:layers
#   error rules-knows-no-generator
```

Undo the second with `git checkout src/course/rules/report.ts`. Then try the README's exercises,
for example: export one more name from `@tutors/rules`, run `pnpm test:architecture`, then
`pnpm generate:api-surface`, and read the diff a reviewer would see.

## Where to read more

- `README.md`: the argument, the gates and four exercises.
- `docs/the-workspace.md`: the three things the split found, and how Node runs TypeScript across
  workspace links.
- `docs/architecture.md`: diagrams of the packages and gates, and the design decisions.
