---
icon:
  type: mdi:trending-up
  color: "#1d4ed8"
---

# Ratchets

A ratchet turns one way. In a codebase, a ratchet is a check that lets a measure improve and refuses
to let it get worse.

## The problem a ratchet solves

Most quality checks compare a measure with a threshold: coverage at least 80%, a bundle at most
1 MiB, no new warnings. The threshold lives in a file, and the easiest way to pass a failing check is
to edit that file. Each such edit can be reasonable on its own: the change is urgent, the drop is
small, the number will be put back later. Over a year the threshold drifts to wherever the code
happens to be, and the check stops meaning anything.

There is a second problem in the other direction. A threshold set far below the measured value lets
a lot of ground be lost before anything fails. A floor of 50% on code that measures 90% will not
notice 30 points disappearing.

## How a ratchet works

A ratchet keeps the threshold, but treats the threshold itself as something checked:

1. **Measure, then set.** The floor or ceiling starts from a measured value less a small, stated
   margin, taken from runs that agreed with each other, so that noise does not fail the build.
2. **Allow tightening, refuse loosening.** A check compares the threshold file with the version last
   committed, or with the branch's base, and fails on a floor lowered or removed, a ceiling raised,
   or a line added to a list of known findings.
3. **Refuse a stale threshold.** Once a measure rises far enough above its floor, the floor must be
   raised, in the same change that earned it.
4. **Keep known problems as a list that only shrinks.** A new finding fails. So does a listed finding
   that has gone away, so the line is deleted and cannot come back unnoticed.

This turns "do not let quality slip" from an intention into a property of the repository. It also
makes every loosening visible: if a threshold must ever move the wrong way, the change has to say so,
in a reviewed diff.

## In rung 9

All of rung 9's thresholds are files in `reports/`: coverage floors, mutation floors, bundle budgets,
and the known findings of the EARS audit, suite health and the accessibility sweep.
`pnpm check:ratchets` (`tools/scripts/checks/ratchets.ts`) compares each with `HEAD`, or with a branch
by `--base main`, and names exactly what was loosened. The floors carry a `staleMargin`, and the
coverage and mutation checks fail once a measure rises that far above its floor. The manifest that
proves `src/` is rung 8's may not change at all.

The rung is honest about one weakness: comparing with the last commit trusts the last commit. A
floor lowered and committed in one step passes locally. `--base main` catches it, and running that
on every pull request is later work.

## Two cautions

A ratchet protects a measure, not the thing the measure stands for. A coverage floor can be held by
tests that assert nothing, which is why rung 9 pairs coverage with mutation testing and suite health.
When a measure becomes a target people work towards, it tends to stop measuring what it did; the
remedy is several measures that are hard to satisfy all at once by gaming one.

And a ratchet only works if the baseline is honest. Rung 9 sets each floor from two runs that
measured the same, rounds down, and subtracts a point, and says so at the top of each file.

## Read further

- T. Winters, T. Manshreck and H. Wright (eds.), *Software Engineering at Google*, O'Reilly, 2020.
  The chapters on testing discuss coverage as a measure and its limits.
- M. Strathern, "'Improving ratings': audit in the British University system", *European Review*,
  1997. The usual source of the general form of Goodhart's law.
- A. Mavin et al., "Easy Approach to Requirements Syntax (EARS)", IEEE International Requirements
  Engineering Conference, 2009. The requirement shapes rung 9's audit holds each Rule to.
