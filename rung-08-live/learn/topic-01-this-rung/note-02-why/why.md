---
icon:
  type: mdi:help-circle-outline
  color: "#00979b"
---

# Why it matters

## What rung 7 left open

Rung 7 gave the reader an account, a server and a database. Every change it made was one a person
asked for and waited on: a lecturer clicks a lock, the server writes it, the page shows it. The
ladder's own record of rung 7 names what that leaves open: two people on the same page cannot see
each other, and a new lock reaches a student only when their reader next reads the course. A
classroom is not like that. A lecturer wants to know who is working now, and on what.

There was a second, older gap. Quizzes, notebooks and whiteboards had been part of the course
format since rung 1, and no rung drew them. They are the learning objects a student does something
with rather than reads, and each one raises a question the static kinds never did: what is shown
before the server has agreed?

## The problems rung 8 solves

**Seeing who is here, without paying for it with the class's privacy or the budget.** The obvious
design is a channel per course that every reader listens on. It delivers every student's page view
to every other student, and its cost grows with the square of the class. Rung 8 does something
plainer. The browser tells the server; the server stores one row per student per course and
publishes only to topics a Tutors Live tab has said it is watching. With nobody watching, nothing
is sent. The reader's own list reads stored rows once a minute, a cost that grows with the class.
And because the server, not the browser, says who the student is, a page cannot claim to be
someone else. Only login, name, picture, mood and the page reach the channel: no email.

**Living with a broker that fails.** Realtime connections drop. When a broker restarts, every tab
loses its socket in the same second, and if they all come back after exactly one second they knock
it over again. The gateway in front of the port waits a random share of a growing interval before
it rejoins, says `degraded` while it waits, and refuses a send rather than pretend. Those rules
live once, in front of every adapter, so they cannot be forgotten by the next one.

**Being honest when the server says no.** An optimistic update shows the change first and asks the
server second. Rung 8 gives three answers to a refusal, each chosen for what the user would lose. A
lock that fails to save is put back and a toast says so, because a lecturer who thinks a topic is
locked when it is not is worse off than one who is told. A whiteboard that fails to save keeps the
drawing and says so, because rolling back would throw the student's work away to make the screen
agree with the server. A quiz records nothing, so there is nothing to disagree about.

**Proving the packages are packages.** Rungs 3 to 7 drew package boundaries and wrote rules about
them, but one application can live happily with boundaries that leak. A second application is the
test. Tutors Live is built from the reader's packages and may import nothing of the reader, so
anything both need must live in a package below them both.

## What it deliberately leaves crude

There is no local Realtime broker, here or in the mono-repo: two browsers see each other over
Realtime only through a Supabase project, and locally Live reads stored activity, a minute behind.
A notebook cannot run code. The full list is at the end of `docs/the-ports.md`.

What rung 8 leaves open is the assurance itself: twenty new Rules, a gateway full of timers and a
second application, and nobody yet checking the checks. That is rung 9.
