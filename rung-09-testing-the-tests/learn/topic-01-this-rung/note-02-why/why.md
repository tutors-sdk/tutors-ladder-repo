---
icon:
  type: mdi:help-circle-outline
  color: "#0f766e"
---

# Why test the tests

A suite that passes says nothing about the suite. This note covers what rung 8 left open, and why
a second layer of checks is worth its cost.

## What rung 8 left behind

By rung 8 the ladder has a reader, a server, a database, Tutors Live, and about a thousand tests,
all of which pass. Each rung has asked whether the code does what the requirements say, and answered
with a test. Nobody has asked whether those tests would notice if the code were wrong.

A green run can hide several kinds of hollow test, and each of these passes:

- a test that runs the code but asserts nothing about what it returns;
- a test marked `.skip`, or a neighbour marked `.only`, which silently skips everything else;
- a test file in a folder no runner's configuration collects;
- a requirement worded so loosely that no scenario could show it false;
- a page no browser journey visits, so no accessibility check has ever seen it;
- a module whose every line runs while nothing checks the answer.

Coverage, the usual answer, finds only some of these. It says a line ran. It does not say that
anything looked at what the line did. Rung 9's coverage floors are honest about this: a floor only
says that tested code has not become untested. Mutation testing is the check that asks the harder
question.

## Why a number needs protecting

A check that compares with a number can always be passed by changing the number. A floor set once
and forgotten drifts down a point at a time, each change reasonable on its own. Rung 9 puts every
such number in `reports/` and adds a check, `pnpm check:ratchets`, that refuses any change that
loosens one. It also refuses a floor left far below what is measured (`staleMargin`), because a floor
that is too low lets the suite lose a lot before anything notices.

## Why the product must not move

If rung 9 fixed bugs in `src/` while adding checks, a reader could not tell which of the checks'
results came from the checks and which from the fixes. Holding `src/` byte for byte to rung 8's keeps
the experiment clean: whatever the new checks find, they find in code a reader has already met. The
cost is that the two bugs the property tests found stay in place, written down as known failures.

## Why each check has a worked failure

A check that has never been seen to fail may not be able to. The ladder met this directly. On its
first mutation run the Realtime gateway scored 0, not because its tests were weak, but because the
tests loaded the original, unmutated file through pnpm's workspace links, so no test ever saw a
mutant. `docs/the-assurance.md` tells the story, and `tools/scripts/checks/mutation-floors.ts` now
refuses a covered mutant that survived having run no test. The worked failures in
`tests/worked-failures/` exist so that every gate has been seen to catch something real.

## Why it stays quick

`pnpm check` still needs no Docker, no account and no network, and is meant to run before every
commit. Mutation testing took about ten minutes on the machine that built the rung, so it runs in
`pnpm check:deep`, before a change is merged rather than before it is committed.

## What is still left open

Rung 9 records what it finds rather than fixing it. Low mutation scores, such as the request
validator's, are kept as floors so they cannot get worse; writing the missing tests is later work.
Lighthouse, load tests and checks on a deployed system need something deployed, and are rung 10's.
Making a release depend on this evidence is the subject of the last companion note.
