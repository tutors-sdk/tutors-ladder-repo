---
icon:
  type: mdi:help-circle-outline
  color: 00979b
---

# Why it matters

The problem rung 7 solves, and what the rung below left open.

## What rung 6 left open

Rung 6 finished the anonymous reader: themes, six languages, settings, the course tree, the
calendar and search. Its own summary of what it left open is short: *the learner is anonymous,
course data is public, and nothing is shared live.*

Everything the rung 6 reader knew, every reader knew. The course came from a public `tutors.json`;
the preferences were in the reader's own browser. That is a strength: the reader can be served as
plain files, from anywhere, and needs nothing to run. It is also a limit. Code that runs in a
browser runs on a machine the reader controls. Whatever it decides, the person at the keyboard can
change: they can edit the page, change what is stored, or write the request by hand. A browser
cannot hold a decision that its own user may not overturn.

## The problem

A lecturer wants to pace a course: to keep next week's topic out of sight until the class reaches
it. That needs three things the rung 6 reader cannot provide.

1. **It must know who is asking.** "A lecturer" is a person, so the reader needs an account.
2. **It must decide, somewhere the asker cannot reach, whether they may.** A student must not be
   able to set or clear a lock by changing their own browser. That decision has to be made by a
   program the student does not run: a server.
3. **It must keep the answer where every reader can find it.** A lock set in the lecturer's
   browser is useless to a student in another. The answer has to live in shared storage: a
   database, with rules about who may read and who may write.

So the rung is one feature run through the whole height of the system, from a switch in the
browser to a policy in Postgres. `docs/the-server.md` follows one lock along that path, step by
step.

## Why one feature

The ladder's plan for rung 7 once carried localisation, logging, metrics, authentication,
authorisation, server boundaries, database access and migrations. That is a rung no one could read.
Localisation moved down to rung 6 and metrics up to rung 10, and what stayed was chosen by asking
what the lock needs. The result is that each new piece has a reason you can see: the session
exists because the server must know who clicked; the role exists because not everyone may lock;
the service key exists because only the server may write; the policy exists because the public key
is in every page. `docs/architecture.md`, design decision 1, records this choice.

## Why it matters beyond Tutors

Almost every application you will work on has this shape somewhere. A client asks; a server
decides from what it can verify, not from what it was told; a database enforces a last line of
rules even if the server is wrong. Getting the boundary in the right place is what keeps a
feature correct when someone uses it in a way you did not intend. The rung also keeps its promise
to the rungs below: anonymous reading still works with none of this switched on, and the checks
still need no Docker, no account and no network.

## What rung 7 leaves open

Two people on the same page cannot see each other, and a new lock reaches a student only when their
reader next reads the course. Rung 8 brings realtime and presence. Some limits no rung removes:
a lock is visible in the course file, and a session cannot be ended from the server. Both are
listed, with reasons, under "Deliberately crude" at the end of `docs/the-server.md`.
