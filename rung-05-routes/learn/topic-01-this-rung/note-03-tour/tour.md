---
icon:
  type: mdi:compass-outline
  color: "#53a878"
---

# A tour of the code

A reading order through rung 5, from a URL arriving to a page being drawn, and the commands that run it. Every path is relative to the rung folder, `rung-05-routes/`.

## Run it first

```bash
pnpm install
pnpm dev              # build the fixture course, then serve the reader on :5173
```

Open `http://localhost:5173/`. The front door loads the minimal fixture course and moves to `/course/localhost:5173`. Follow a card and watch the address bar: the kind, then the course, then the path. Open `http://localhost:5173/?course=/demo-course/tutors.json` for the second fixture, which is served below a path, and look for `%2F` in its course id.

## Read it in this order

1. **`docs/the-routes.md`.** The rung's own account: the shape of a URL, the route defect, the course id and the layers. Ten minutes well spent before any code.
2. **`src/apps/reader/src/routes/+page.ts`.** The front door. It reads `?course=`, loads the course and redirects to the course's own route. A few lines of code under a long comment.
3. **`src/apps/reader/src/routes/(course-reader)/note/[courseid]/[...loid]/+page.ts`.** One typed route. Its `load` passes the course id and `url.pathname` to the course service and returns the learning object. Compare it with the `lab` and `topic` routes beside it.
4. **`src/services/course/src/course/services/course.svelte.ts`.** The course service: `readCourse`, `readTopic`, `readLab`, `readLo` and `readWall`. Notice that `readTopic` asks `topicIndex` and never `loIndex`.
5. **`src/services/course/src/course/services/lo-tree.ts`.** Where the course is decorated after loading: the placeholder in each `route` is filled, the indexes are built, and `determineCourseUrl` turns a course id into an address.
6. **`src/platform/runes/src/index.svelte.ts`.** The four shared runes. Then search the UI for `currentLo` and `currentCourse` to see who reads them.
7. **`src/ui/components/src/layout/Card.svelte`.** A card. Its link is the learning object's route; the colours table at the top says which rung moves it.
8. **`.dependency-cruiser.cjs`.** The arrows between the layers, written as rules, each with a comment saying why.
9. **`tests/bdd/features/navigation.feature`.** Rules 0017 to 0021, then their steps in `tests/bdd/steps/navigation.steps.ts`.
10. **`playwright.config.ts` and `tests/e2e/navigation.spec.ts`.** The browser tests, and how they build the reader before they start it.

## Check it

```bash
pnpm check            # types, layers, dead code and every unit, contract, BDD and component test
pnpm test:e2e         # build the reader, serve it and drive it in Chromium (eleven tests)
```

`pnpm check` needs no network: the component tests answer any request for another machine with an empty 404. `pnpm test:e2e` needs Playwright's Chromium, which `pnpm exec playwright install chromium` fetches once.

## Build this course

```bash
pnpm learn
```

This course lives in `learn/`. `pnpm learn:build` checks it with the rung's own `tutors validate`, then builds it with `tutors website` into `learn/html/` and with `tutors build` into `learn/json/tutors.json`. Neither output is committed. `pnpm learn` does the same, then opens the course in this rung's reader. To read the static site instead, open `learn/html/index.html`.

## Things to try

- Make `readTopic` read `loIndex` instead of `topicIndex` and run `pnpm test`. Rule 0018 should fail.
- In a file under `src/ui/navigation/`, import a component from `src/ui/components/` and run `pnpm check:layers`.
- In the reader, follow a card on the demo course, reload the page, and confirm the course is still the demo course.
