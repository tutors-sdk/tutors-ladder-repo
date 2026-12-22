---
icon:
  type: mdi:help-circle-outline
  color: 00979b
---

# Why rung 10 matters

## What the rung below left open

Rung 9 ends with a product that is well tested and well checked, and that never leaves the
repository. Everything it proves, it proves on a developer's machine or in CI: the suite is
healthy, the mutants are killed, the generator's output for a real course has not drifted. None of
that says what happens once a change is in front of students.

Rung 9's own document, `rung-09-testing-the-tests/docs/the-assurance.md`, names some of what it left
for rung 10. Mutation runs over thirteen modules chosen by hand, because mutating every module needs
a machine to do it every night. Lighthouse, the load tests, and the container and release checks wait
for a rung that has something deployed. And the product
itself is incomplete: there is no catalogue, no Time dashboard, no validator app, and the `tutors`
program cannot import, rewire or create a course.

## The problem rung 10 solves

A system that people depend on has to answer questions that tests do not ask:

- **Which version is running, and what is in it?** Production must be one named release, and that
  name must lead to an exact commit, an exact image and a list of what changed.
- **Is it the thing that was checked?** An image rebuilt after it was tested is a different image,
  even from the same commit. The digest that was judged must be the digest that runs.
- **Is it working right now?** Something has to say, continuously, whether students can read their
  course, and how fast.
- **How bad is bad?** A single slow request is not an incident. Rung 10 writes down how much
  failure is acceptable, and pages a person only when the rate of failure threatens that.
- **What do we do when it is wrong?** Going back must be one known step that has been tested, not
  an improvised repair under pressure.
- **Who may do all this?** Releasing and deploying are powerful acts. They need a second person,
  the least permission that works, and a record that can be checked.

Each answer is a file or a workflow in this rung. The version is in `release/deployed.json`. The
release candidate's images are promoted, not rebuilt. The health probes and `/metrics` say whether
it works. `release/slo.yaml` says how bad is bad. `pnpm deploy:pin` with the previous version is how
you go back. `release/SOP.md` says who does what.

## Why it matters to the ladder

The nine rungs below each add one idea and keep the rest small enough to read. That only works if
the ideas are real: if "lift, then trim" leads to the code the project actually runs. Rung 10 is the
proof. When a learner reaches it, every package they met on the way should be here, at the same
path, doing the same job, with the operational work around it that a real deployment needs.

It is also where the ladder's release thread ends. Rungs 1 to 7 are released by hand through one
workflow. Rung 8 lets release-please write the release pull request, and rung 9 attaches evidence
to the release. Rung 10's release idea is **automation with guard rails**: the same automation,
made safe to leave running. The companion topic explains each guard.

## Why it is the largest rung

Rung 10 is not a teaching simplification, so it is much larger than the others, and it carries
history: superseded designs, workflows kept as a rollback, and guides written for releases that are
over. Read it for its shape first. The tour in the next note gives a short path through it.
