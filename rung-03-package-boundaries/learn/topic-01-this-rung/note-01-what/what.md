---
icon:
  type: mdi:package-variant-closed
  color: "#00979b"
---

# What this rung adds

Five folders under `src/` become five packages, each with a `package.json` and one entry point.

## The same program, cut into packages

Rung 3 does what rung 2 does, with the same three commands: `tutors website`, `tutors build` and
`tutors validate`. Almost no behaviour changed. What changed is that each folder under `src/` is
now a pnpm workspace package with its own `package.json`:

| Package | Folder | What it holds |
| --- | --- | --- |
| `@tutors/types` | `src/course/types` | the vocabulary and the shape of `tutors.json`; imports nothing |
| `@tutors/model` | `src/course/model` | the `Course` in memory, and the markdown that fills it |
| `@tutors/rules` | `src/course/rules` | the validator's rules, V001 to V012; depends only on `@tutors/types` |
| `@tutors/gen` | `src/course/generator` | parses a course folder and writes `tutors.json` or a static site |
| `@tutors/cli` | `src/apps/cli` | the `tutors` command; the composition root |

`pnpm-workspace.yaml` finds them with one glob, `src/**`. Every package is `private`, and every
dependency between packages is written `workspace:*`, so pnpm links the folder in rather than
fetching anything.

## One door per package

Each manifest has the same `exports` field:

```json
"exports": { ".": "./index.ts" }
```

That line means a package can be imported only by its name. An import such as
`@tutors/rules/tree.ts` is refused by Node with `ERR_PACKAGE_PATH_NOT_EXPORTED`. The CLI's entry
point is `./tutors.ts`; its `main.ts` is the program, run as a `bin`.

There is still no build step. The packages are TypeScript and nothing compiles them: pnpm links a
workspace package as a symbolic link, Node resolves the link to its real path under `src/`, and
that path is outside `node_modules`, so Node strips the types and runs the file.
`docs/the-workspace.md` explains this in full.

## New gates

The split comes with checks that fail when a boundary is crossed:

- `tests/architecture/packages.test.ts` holds that there are exactly five packages, each exporting
  only `"."`; that no source file imports `@tutors/name/path`; that every `@tutors/...` a package
  imports is declared in its `dependencies`, and every one declared is imported; that every range
  is `workspace:*`; and that `reports/api-surface.md` is up to date.
- `.dependency-cruiser.cjs` holds seven rules about direction, for example
  `rules-knows-no-generator` and `course-types-import-nothing` (`pnpm check:layers`).
- `knip.json` configures knip to find files nothing imports and dependencies nothing uses
  (`pnpm check:deadcode`).
- `tools/api-surface.ts` writes `reports/api-surface.md`: every name each package offers the
  others, read with TypeScript's own compiler. Today that is 20 names from `@tutors/types`, 65
  from `@tutors/model`, 32 from `@tutors/rules`, 5 from `@tutors/gen` and 5 from `@tutors/cli`.

## Requirements in Gherkin

The six requirements from rung 1 and the seven from rung 2 move into three feature files in
`tests/bdd/features/`: `website.feature`, `build.feature` and `validate.feature`. Each requirement
is a `Rule:` with an id from `@rule-0001` to `@rule-0013`. `@amiceli/vitest-cucumber` binds them
to the step files in `tests/bdd/steps/`, strictly in both directions: a Rule no step file claims
fails the suite, and so does a scenario name the feature file does not have.

`pnpm check` runs the lot in order: types, layers, dead code, then the tests.
