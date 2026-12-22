---
icon:
  type: mdi:check-decagram-outline
  color: "#00979b"
---

# Architecture rules as tests

An architecture that is only drawn in a diagram drifts. One that is checked on every change
stays as drawn, or fails out loud.

## The idea

Most rules about structure are easy to state and easy to break: "the validator does not use the
generator", "the contract imports nothing", "only the CLI puts the pieces together". Each is true
on the day it is written. Each is broken, months later, by one reasonable-looking import that a
reviewer does not notice.

The answer is to write the rule as something a machine runs. Neal Ford, Rebecca Parsons and
Patrick Kua call such a check an **architectural fitness function**: an objective test of how well
a system keeps one of its architectural characteristics. A fitness function can measure many
things (performance, security, coupling), but the simplest and most common kind checks
dependencies: which parts may import which.

Treated this way, an architectural decision has the same life as any other requirement. It is
stated in one place, it runs with the tests, and breaking it fails the build with a message that
names the rule.

## Three kinds of check in rung 3

**Rules over paths.** `.dependency-cruiser.cjs` holds seven rules. Each names a set of source
files by path and the files they may not import, for example:

```js
{ name: "rules-knows-no-generator",
  from: { path: "^src/course/rules/" },
  to:   { path: "^src/course/generator/" } }
```

`pnpm check:layers` runs them. The rules work on paths rather than package names on purpose:
layers are not one-to-one with packages, and the real Tutors mono-repo enforces its layers by path
patterns across many more packages.

**Tests over manifests.** `tests/architecture/packages.test.ts` is an ordinary Vitest test that
reads every `package.json` and every source file. It holds that the imports and the declared
dependencies are the same set, in both directions. Rules like these are cheap to write as plain
tests, and a plain test can say exactly what to do when it fails.

**Reports over surfaces.** `reports/api-surface.md` is generated, committed, and compared with the
code on every run. That is a fitness function for "nothing widens a package's surface by
accident". The next note covers it.

## Overlap is a feature

The gates overlap, and each catches something the others miss. A manifest says what may be
imported; only a direction rule says the import is wrong even when it is declared. Node's
`exports` map refuses a deep import at run time; the architecture test refuses it in source before
anything runs. knip finds files and dependencies nothing uses. Try the README's exercise of making
`@tutors/types` import `@tutors/model`: three checks fail, each with a different message, and each
message points somewhere different.

## What makes a good rule

- It states a decision someone actually made, with a comment saying why. Every rule in
  `.dependency-cruiser.cjs` has one.
- It fails with a message that names the rule and the files.
- It is not wrong about the project. knip in rung 3 does not check unused exports, because
  `@tutors/model` legitimately exports more than this rung uses. A gate that is wrong teaches
  people to ignore gates.
- It runs with everything else. All of rung 3's gates sit inside `pnpm check`.

## Read further

- Neal Ford, Rebecca Parsons and Patrick Kua, *Building Evolutionary Architectures* (O'Reilly,
  2017; the second edition adds Pramod Sadalage): fitness functions.
- The dependency-cruiser documentation, including its rules reference (on GitHub as
  sverweij/dependency-cruiser).
- The ArchUnit user guide (archunit.org): the same idea for Java, written as unit tests.
