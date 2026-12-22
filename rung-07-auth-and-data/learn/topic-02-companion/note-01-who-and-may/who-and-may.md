---
icon:
  type: mdi:account-question-outline
  color: 00979b
---

# Authentication against authorisation

Who someone is, and what they may do, are two different questions.

## Two questions

**Authentication** answers *who is asking?* It turns a request into a known identity, or into
nobody. **Authorisation** answers *may they do this, to this?* It takes an identity, an action and
a resource, and says yes or no.

The two are easy to blur, because they usually happen in the same request, and the result of the
first is the input to the second. Keeping them apart matters because they fail differently. A
mistake in authentication lets someone be somebody they are not. A mistake in authorisation lets
a real, correctly identified person do something they should not. The second is the more common
fault in real systems: the OWASP Top Ten lists broken access control first.

Rung 7 keeps them in separate places. The identity handle in `hooks.server.ts` answers the first
question once per request and puts the answer in `locals.actor`. The route then asks the second,
in a fixed order: who (`requireUser`, 401 for nobody), what (is the request well formed), and may
they (`authorize(user, "content:lock", …)`, 403 if not). 401 and 403 are the HTTP status codes for
the two questions: "I do not know who you are" and "I know who you are, and no".

## Principles that outlast any framework

Saltzer and Schroeder set out a handful of design principles for protection in 1975, and they
still describe good practice. Several are visible in this rung.

- **Complete mediation.** Every access is checked, every time, at a point the caller cannot
  bypass. A control that is only hidden in the interface protects nothing: rung 7 draws Educator
  Control only for an educator, but treats that as a courtesy, and the server refuses a student
  who writes the request by hand.
- **Fail-safe defaults.** The answer is no unless something says yes. A course whose host the
  server may not read has no educators, so the answer is 403; a course whose host cannot be reached
  answers 503 rather than guessing.
- **Least privilege.** Each part holds only the power it needs. The browser's key may read two
  tables and write none; only the server holds the key that writes.
- **Trust what you can verify, not what you are told.** The server takes the login from the
  verified session, never from the request body, and takes the list of educators from the course's
  own published file, not from the browser. Tests send a forged `locked_by` to make sure it is
  ignored.

## Where the rules live

Authorisation needs a source of truth for roles. Common choices are a table of roles in the
database, claims carried in a signed token, or an outside directory. Rung 7 uses a fourth: the
course author already says who teaches the course, in `enrollment.yaml`, and that list is
published in `tutors.json`. `can()` reads it, and `@tutors/rbac`'s permission table says an
educator may `content:lock`. One check, in one module, means one behaviour to test. The cost is
that a role can be a few minutes old, because the server keeps a course's list for five minutes.

This is role-based access control in its simplest form: people have roles, roles have
permissions, and a check asks whether any of a person's roles grants the permission for this
resource. Larger systems add attributes (the time, the resource's owner) and policy engines, but
the separation stays the same.

## Know what you are protecting

The rung is honest about one limit. The lock hides a topic in the reader, but `tutors.json` is
public, so the lock is a teaching aid, not access control over content. The server protects the
*lock*: only an educator can set it. Being clear about which asset a control protects is part of
the design, and the rung writes it down.

## Read further

- Jerome Saltzer and Michael Schroeder, "The Protection of Information in Computer Systems",
  *Proceedings of the IEEE*, 1975.
- OWASP Top Ten, the entry on broken access control, and the OWASP Authorization Cheat Sheet.
- NIST Special Publication 800-63B, *Digital Identity Guidelines: Authentication and Lifecycle
  Management*.
