---
icon:
  type: mdi:broadcast
  color: "#7c3aed"
---

# Realtime: publish and subscribe, and presence

## Request and response, and what it cannot do

Everything up to rung 7 is request and response. The browser asks; the server answers; nothing
happens until someone asks again. That is enough for reading a course. It is not enough for "who
else is here?", because the answer changes while nobody is asking. A page could ask every few
seconds (polling), but most of those requests return nothing new, and the answer is always up to
one interval old.

## Publish and subscribe

Publish and subscribe turns it round. A **publisher** sends a message to a named **topic** (also
called a channel) and does not know who will receive it. A **subscriber** joins a topic and is told
of each message as it arrives. A **broker** sits between them and does the delivery. Neither side
knows the other, so either can come and go, and more subscribers cost the publisher nothing.

In a browser the connection to the broker is usually a WebSocket: one long-lived, two-way
connection over which the broker pushes messages. Supabase Realtime, which rung 8 uses, offers
*broadcast* (messages on a topic) and can also be published to over plain HTTP, without opening a
socket at all. Rung 8 publishes that way from the server.

Three things are easy to forget:

- **Delivery is not guaranteed.** A broadcast reaches whoever is subscribed at that moment. A
  subscriber who was offline misses it. Anything that must not be lost belongs in a database, with
  the broadcast as a prompt to look.
- **Connections fail together.** When a broker restarts, every client reconnects at once. Clients
  should wait a random share of a growing interval (exponential backoff with jitter) so they do not
  all return in the same instant.
- **Fan-out has a cost.** If every member of a group subscribes to one topic and every member
  publishes to it, each message goes to everyone: the traffic grows with the square of the group.

## Presence

Presence is the question "who is here now?". It looks like a stream of events, but it is really a
piece of state that goes stale: a person is present until they have not been heard from for a
while. Some brokers track it for you; others leave it to the application. Either way three
decisions have to be made: what counts as being here, how long silence lasts before someone has
left, and who is allowed to see it.

Rung 8 answers them in the plainest way that works. Being here is a stored row per student per
course, written by the server when the student opens a page; it lasts five minutes; the reader's
online list reads those rows once a minute, so its cost grows with the class rather than its
square. Only Tutors Live listens over Realtime, and the server publishes only to topics a Live tab
has said it is watching. The stored rows are the truth; the broadcast is a faster way to hear about
them. That is also why the rung works without a broker: Live falls back to reading the rows.

Privacy is a presence decision, not an afterthought. A presence feed tells others where someone is.
Rung 8 sends only the student's login, name, picture and mood, never an email, and the server,
not the browser, says who the student is.

## Read further

- Gregor Hohpe and Bobby Woolf, *Enterprise Integration Patterns* (Addison-Wesley, 2003): the
  Publish-Subscribe Channel and the patterns around it.
- Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), chapter 11 on
  stream processing and messaging systems.
- IETF RFC 6455, *The WebSocket Protocol*.
- Marc Brooker, "Exponential Backoff and Jitter", AWS Architecture Blog (2015).
