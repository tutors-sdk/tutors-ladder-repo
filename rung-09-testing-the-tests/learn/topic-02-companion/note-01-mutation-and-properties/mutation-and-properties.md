---
icon:
  type: mdi:dna
  color: "#1d4ed8"
---

# Mutation and property-based testing

Two ways to test a suite: break the code and see whether a test fails, and generate inputs nobody
wrote down.

## Mutation testing

A test suite is supposed to fail when the code is wrong. Mutation testing checks that directly. A
tool makes one small change to the program, such as turning `<` into `<=`, replacing a condition
with `true`, or emptying a block, and runs the tests. Each changed program is a *mutant*. If some
test fails, the mutant is *killed*. If every test still passes, it *survived*: the suite would not
have noticed that mistake. The *mutation score* is the share of mutants killed.

The idea rests on two observations from the 1970s. Most real faults are small slips, close to the
correct program. And tests that catch the small slips tend to catch larger faults built from them
too. So a suite that kills most simple mutants is a suite that notices most simple mistakes.

Coverage and mutation answer different questions. Coverage says a line ran. Mutation says whether
anything depended on what it did. A test that calls a function and asserts nothing reaches full
coverage and kills no mutants.

Some practical limits:

- **Cost.** Every mutant needs a test run. Tools reduce this by running only the tests that reach the
  changed line, and by leaving some mutants out. Rung 9 mutates thirteen chosen modules, and skips
  *static* mutants, which change code that runs when a module loads.
- **Equivalent mutants.** Some changes do not change behaviour at all, and no test could kill them.
  They hold a score below 100 for reasons that are not the suite's fault.
- **A score is per module.** A total lets a strong module hide a weak one, so rung 9 gives each
  mutated module its own floor.
- **The tool can be wrong.** A mutant that survived having run no test says nothing about the suite.
  Rung 9 refuses such a result outright.

Rung 9 uses Stryker, with its Vitest runner. Its report shows each surviving mutant in its source,
which makes it a list of the tests nobody has written yet.

## Property-based testing

An example-based test checks one input its author thought of. A property-based test describes a
whole class of inputs, generates many of them, and checks a *property* that must hold for every one:
"a quiz saved with Windows line endings reads as the same quiz", or "a request body over the limit
gets a 4xx and saves nothing". When a generated input breaks the property, the tool *shrinks* it to
the smallest input that still fails, which is usually much easier to read than the first one found.

Good properties are often relationships rather than exact answers: a round trip (write then read
gives back what you started with), an invariant (the reader keeps exactly the well-formed questions,
in order), or agreement between two parts (the validator names exactly the questions the reader
drops). The last of these is how rung 9 found a quiz question that disappears without a warning.

Random inputs make a failing run hard to repeat, so a property test needs a seed. Rung 9 fixes it at
20261216 with 200 runs per property, and a failure prints the seed and path that reproduce it.

## How the two fit together

The property tests also run inside the mutation run. A mutant that no example test kills may be
killed by a generated input, and a property that kills no mutants is worth a second look.

## Read further

- R. A. DeMillo, R. J. Lipton and F. G. Sayward, "Hints on Test Data Selection: Help for the
  Practicing Programmer", *IEEE Computer*, 1978. The paper that introduced mutation analysis.
- Y. Jia and M. Harman, "An Analysis and Survey of the Development of Mutation Testing", *IEEE
  Transactions on Software Engineering*, 2011.
- K. Claessen and J. Hughes, "QuickCheck: A Lightweight Tool for Random Testing of Haskell
  Programs", ICFP 2000. The origin of property-based testing as most tools now practise it.
- The Stryker Mutator and fast-check documentation, for the two tools rung 9 uses.
