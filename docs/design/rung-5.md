# Rung 5 design: every card navigates

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** rung 4's cards are dead ends. **Adds:** typed routes, component layers,
shared page state.

```text
rung-5/src/
├─ apps/reader/src/routes/(course-reader)/
│  ├─ course/[courseid]/                       as rung 4
│  ├─ topic · lab · note · tutorial/[courseid]/[...loid]/
│  ├─ talk · paneltalk · video/[courseid]/[...loid]/
│  └─ wall/[type]/[courseid]/
├─ services/course/src/
│  ├─ course/                                  readLo · readTopic · readLab · readWall · live-lab
│  └─ markdown/                                code highlighting, Marp and Mermaid
├─ platform/runes/                             currentCourse · currentLo · current lab step
└─ ui/
   ├─ primitives/                              + LoReference · sanitize
   ├─ components/src/
   │  ├─ content/                              Note · Video · Podcast · lab/ · talk/
   │  ├─ layout/                               Card · Cards · Panels · Units · Wall
   │  └─ structure/                            Composite · Context · LoContext
   └─ navigation/                              + SecondaryNavigator · Breadcrumbs · titles
```

- Rung 4's `components/src/learning-objects/` folder is flattened to the rung-10 names.
- The URL carries the id chain (`[...loid]`). Lookup matches the real reader: the whole path is the
  key into `loIndex`. Units and side panels share their topic's route, so they render inside the
  topic and never own a page.
- `sanitize` (DOMPurify) arrives here, because `Note` and `Lab` depend on it.
- **Trimmed:** locks, translations, theme switching and Adobe's PDF viewer.

**Proof**

- A route-coverage test walks both fixture courses. Every offered card either resolves to its own
  page or is on a short written list: external links, downloads, and the kinds held for rung 8.
- It also compares the reader's pages with the static generator's.
- Browser tests: home → topic → lab → next step → back, and a deep link opened cold.

**Leaves open:** everyone gets the same appearance, in English, with no view of the whole course.
