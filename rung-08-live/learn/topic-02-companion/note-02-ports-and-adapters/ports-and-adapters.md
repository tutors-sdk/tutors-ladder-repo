---
icon:
  type: mdi:power-plug
  color: "#7c3aed"
---

# Ports and adapters

## The idea

An application talks to things it does not own: a database, a message broker, an identity
provider, the clock. Each speaks its own protocol, and each will change, fail or be replaced. If
the application's code calls them directly, everywhere, then every one of those changes is a change
everywhere, and none of the code can be tested without the real thing.

Ports and adapters, which Alistair Cockburn called the *hexagonal architecture*, draws a line
around the application. On the inside the application states what it needs, in its own words: a
**port**, usually an interface. On the outside an **adapter** implements the port for one
particular technology. The application depends on the port and never on the adapter; the adapter
depends on the port and on its technology. Which adapter is used is decided once, at the edge,
in what earlier rungs call the composition root.

The test of a good port is that it is shaped by the application's needs and not by the first
technology behind it. The test of a good adapter is that it holds no policy: it translates calls
and results, and nothing more. Anything that must be true whichever technology it is belongs on the
application's side of the line.

## Why it pays

- **One place for the rules.** Policy written once, in front of the port, applies to every adapter,
  including ones not yet written.
- **Replaceable technology.** Changing the broker is a new adapter, not a change across the
  codebase.
- **Testable without the world.** A test supplies an adapter of its own, which can fail on demand,
  and exercises the real application code in front of it.
- **A graceful nothing.** An adapter that does nothing lets the application run where the
  technology is absent, instead of failing.

The costs are real too. A port is one more indirection, and a port designed too early, before the
second use is known, tends to mirror the first technology and has to be redrawn. A port is worth it
when there is policy to protect or a second adapter in sight.

## In rung 8

The port is `@tutors/realtime`. Its adapter interface has two calls, `publish` and `join`, in
Tutors' own words: a `Topic` is a branded string built only through `topics`, never a name a page
invents. In front of the port, the gateway holds the policy: the budget of 10 broadcasts a second,
the ceiling of 3 channels, the jittered rejoin, the counts. Behind it there are three adapters, one
for each reason above. Supabase is the real technology. `offlineAdapter` is the graceful nothing,
chosen when no project is configured. The in-memory adapter in `tests/support/memory-realtime.ts`
lets the tests make a channel fail and watch the real gateway respond.

A port is only a port while nothing goes round it, so the rung enforces the boundary. Rule 0063
searches `src/` for `.channel(` and finds it in the Supabase adapter alone. The one exception,
recorded rather than hidden, is the whiteboard editor's iframe, which joins a shared board's
channel itself, as upstream does.

The same shape appears elsewhere in the ladder: `@tutors/identity` is a port with Better Auth
behind it in `services/identity/sveltekit`, and a layer rule keeps Better Auth there.

## Read further

- Alistair Cockburn, "Hexagonal Architecture" (2005), the original description of ports and
  adapters, on his own site.
- Steve Freeman and Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*
  (Addison-Wesley, 2009): ports and adapters from the side of the tests.
- Robert C. Martin, *Clean Architecture* (Prentice Hall, 2017): dependency direction and
  boundaries.
