---
icon:
  type: mdi:link-variant
  color: "#53a878"
---

# URLs as an interface

A URL looks like an address, but once people can bookmark it, share it and link to it, it is an interface: a promise to everyone outside the program about what a string will open. Rung 5 is the rung where the reader starts making that promise.

## What a URL is for

A URL names a resource. RFC 3986 gives it a fixed grammar: a scheme, an authority (the host), a path, an optional query and an optional fragment. Each part has a job. The path is hierarchical and names the thing; the query carries parameters; the fragment points inside a page and never reaches the server.

Those jobs matter for an application that lives in the browser. A single-page application like the Tutors reader decides what to draw from the URL alone when a page is opened cold, so whatever it needs to know has to be in the URL, in a part that survives the journey. Rung 4 kept the chosen course in the query. A link to another page carries its own query, not the current one, so the course would have been lost at the first click once cards became links. Rung 5 moves the course into the path, where every link carries it.

## Routing: from a string to a page

Routing is the mapping from a URL to the code that answers it. SvelteKit routes by folder: `src/routes/note/[courseid]/[...loid]/+page.ts` matches any URL whose path starts `/note/`, names the next segment `courseid`, and gathers the rest into `loid`. The brackets declare parameters; the `...` declares a rest parameter that can span several segments. The reader keeps its routes inside a folder named `(course-reader)`: a name in parentheses groups routes under one layout and does not appear in the URL.

Two decisions shape the reader's routes, and both are worth copying.

**The kind is in the URL.** `/note/…`, `/lab/…` and `/talk/…` go to different routes, so each route knows which component to draw before it has read anything. The URL is typed.

**The rest of the path is a key, not a set of instructions.** The route does not take `loid` apart to walk the course tree. It hands the whole path to the course service, which looks it up in an index. The generator writes each learning object's route, and the reader only has to find it again. One place owns the shape of a URL; everyone else treats it as opaque.

## Keeping a URL working

A link written today should open the same thing next year. Tim Berners-Lee made the point in "Cool URIs don't change": a URL that moves breaks every bookmark and every link to it, and nobody tells the people who made them. That is why rung 5 does not fix the defect it finds, that a unit shares its topic's route. Changing `route` would change every generated site's URLs and every deep link into the real reader. The reader works around it instead, and a Rule holds the workaround in place.

## URLs in the release contract

From rung 5 the reader's URLs are part of what a release promises. In the ladder's release design, a rung states its contract in `docs/the-release.md`, and from rung 5 that contract includes the reader's routes: removing or reshaping a route is a major change under semantic versioning, adding one is minor. The design also has rung 5 compare its route list with the last release's, so that a route which disappears is noticed before the tag is made, not after a student's bookmark fails.

## Read further

- RFC 3986, *Uniform Resource Identifier (URI): Generic Syntax*, IETF, 2005.
- Tim Berners-Lee, "Cool URIs don't change", W3C Style, 1998.
- The SvelteKit documentation, "Routing" and "Loading data".
- *Semantic Versioning 2.0.0*, semver.org.
