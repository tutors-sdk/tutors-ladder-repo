---
icon:
  type: mdi:help-circle-outline
  color: "#53a878"
---

# Why every card needs a route

A reader that cannot follow a card is a picture of a course, not a way to study one. Rung 5 closes the gap rung 4 left open, and in doing so meets three problems that a home page alone never exposed.

## What rung 4 left open

Rung 4 proved that the reader could fetch `tutors.json` and draw a home page that looks like the real one. Its cards were `<article>` elements, and nothing followed from them. Its own summary in `docs/the-ladder.md` says so: the home-page cards are dead ends, and rung 5 adds typed routes and the full component framework.

## Problem one: a URL has to find its page again

When a student follows a card, or reloads a page, or pastes a link from a friend, the reader starts from nothing but the URL. It has to turn that string back into one learning object in one course. Rung 5 does this the way the mono-repo's reader does: the route's `load` hands `url.pathname` to the course service, which looks the whole path up in an index.

That raises a defect in the course format. Rung 4 measured it in `tests/unit/route-measurement.test.ts`: `route` is not unique. A unit writes no path segment of its own, so it is given its topic's route, and a `Map` keyed by route keeps the last writer. A lookup by a topic's route could find one of its units instead.

The reader lives with this rather than fixing the format. Topics have an index of their own, so the shared route always finds the page the unit sits on, and a unit is drawn as a panel on that page. Rule 0018 opens the route of every unit in both fixture courses and checks that what comes back is the page holding it. Changing `route` in the format would change the published contract, every generated site's URLs and every deep link into the real reader.

## Problem two: the chosen course must survive a click

On rung 4 the course was named in the query string, `/?course=…/tutors.json`. A query string does not follow a link to another page, so a student who chose a course would lose it at the first click. The mono-repo has no `?course=` at all: its course id is the course's address, and every route carries it.

Rung 5 keeps the query as a front door and turns it into an id at once. One ladder change was needed: a course served below a path, such as `localhost:4173/demo-course`, would be two URL segments and match no route, so the ladder writes the slash as `%2F` and the id stays one segment. Rule 0020 opens three course choices and follows every card on every page they lead to, checking that every link keeps the id.

## Problem three: course HTML is somebody else's HTML

Notes, lab steps and summaries reach the page through Svelte's `{@html}`, inside the reader's own origin. A course is written by someone other than the reader's authors, so its HTML cannot be trusted. Every piece goes through the lifted `sanitize` (DOMPurify, with the mono-repo's allow-list of iframe hosts). The plan had the sanitiser arriving at rung 7; it arrives here because `Note` and `Lab` arrive here, and they are not lifted without it. Rule 0021 builds a course with script in its note, lab and topic and checks that none of it reaches the page.

## Why it matters

Once every card navigates, the reader's URLs become something other people depend on: bookmarks, links in a learning management system, links in emails. That is why, from rung 5, the reader's URLs are part of what a release promises. The companion topic picks up that idea.

## What is still crude

`docs/the-routes.md` ends with a list. There is no course tree, search or calendar, so nothing links to the wall pages yet (rung 6). Everyone gets one theme in English (rung 6). There are no accounts or locks (rung 7). Quiz, notebook and whiteboard have no route (rung 8).
