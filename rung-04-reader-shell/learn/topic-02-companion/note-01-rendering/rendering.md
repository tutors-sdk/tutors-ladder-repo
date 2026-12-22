---
icon:
  type: mdi:monitor-screenshot
  color: 245D91
---

# Where a page is rendered

Every web page is HTML in the end. The question is where, and when, that HTML is made. There are
three broad answers, and the ladder uses two of them by rung 4 and the third by rung 7.

## Static rendering: at build time

A program runs once, before anyone visits, and writes a finished HTML file for every page. Any
plain file host can serve the result. Pages arrive fast, need no JavaScript to read, and are easy
for search engines and screen readers. The cost is that everything a page shows must be known when
the build runs, and a change means a rebuild.

This is what rungs 1 to 3 do. `tutors website` writes a folder per learning object into `html/`.
Generators such as Hugo, Jekyll and Eleventy work the same way. *Prerendering* is the same idea
applied to some routes of an application framework.

## Server rendering: at request time

A server builds the HTML for each request, so a page can depend on who is asking and on data that
changed a moment ago. The first view arrives as complete HTML. The cost is a server that must be
running, scaled and secured, and a round trip to it for every page it renders.

## Client rendering: in the browser

The server sends a small HTML shell and a JavaScript bundle. The bundle runs in the browser, fetches
data and builds the page there. Once loaded, moving between pages needs no further HTML from the
server, so the application can feel immediate. The costs are a slower first view, a page that shows
nothing without JavaScript, and data fetched by the browser across origins, which the data's host
must permit (CORS).

A single-page application, or SPA, is the usual form: every unknown path is answered with the same
shell, and a client-side router decides what to draw.

## Hydration: the common mixture

Frameworks such as SvelteKit, Next.js and Nuxt usually render on the server first and then
*hydrate*: the browser runs the same components over the server's HTML and takes over from there.
That combines a fast first view with a responsive application, at the price of running the code in
two places.

## The choice rung 4 made

A Tutors course is not known when the reader is built. It arrives at runtime as `tutors.json`, from
whatever host the reader is pointed at. Nothing about the course can be rendered before the browser
has fetched it, so a server would have nothing to do. Rung 4 therefore turns server rendering off
(`ssr = false` and `prerender = false` in `src/apps/reader/src/routes/+layout.ts`) and uses
SvelteKit's static adapter with a `200.html` fallback, so any path gets the shell.

The consequences are the ones the model predicts. The reader deploys as static files to any host.
The course host must allow the reader's origin. A visitor with JavaScript turned off sees nothing,
while the static site from rung 1 still works for them, which is one reason Tutors keeps both.

Rung 7 revisits the decision: the reader gains a server for sign-in and data, while course pages
are still drawn in the browser. The choice is per page and per need, not once for a whole system.

## Read further

- Jason Miller and Addy Osmani, "Rendering on the Web", on web.dev: the standard map of these
  options and their costs.
- The SvelteKit documentation, sections "Page options" (`ssr`, `csr`, `prerender`) and "Single-page
  apps" with `adapter-static`.
- MDN Web Docs, "Cross-Origin Resource Sharing (CORS)".
