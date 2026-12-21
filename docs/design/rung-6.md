# Rung 6 design: theming, settings, tree and calendar

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** can the reader adapt to its reader? **Adds:** design tokens, persisted
preferences, message catalogues, accessible navigation.

```text
rung-06-reader-features/src/
├─ apps/reader/…/search/[courseid]/
├─ platform/i18n/                              catalogues for the six languages
└─ ui/
   ├─ themes/                                  theme service · icon sets · card and code styles
   ├─ accessibility/                           focus trap · announcements · reduced motion
   ├─ primitives/                              + Menu · MenuItem · Sidebar · LoContextTreeView
   └─ navigation/                              + LayoutMenu and switchers · CourseNavigation ·
                                                 LoContextTree · TOC · Calendar · Info · Search
```

- The calendar reads the course's own `calendar.yaml` through `course/model`; no new service.
- **Trimmed:** seasonal themes and guided tours (rung 10).

**Proof**

- Preferences survive a reload, and corrupt stored values fall back to defaults.
- Every language has every message key.
- axe passes on each page type in light, dark and high contrast.
- The tree, menus and sidebar work by keyboard, and reduced motion is respected.

**Leaves open:** the reader does not know who you are, and nothing can be private to a course.

## As built

**Deviations.** Each is the smallest change that let the rung work; the reasons are in
[`rung-06-reader-features/docs/the-preferences.md`](../../rung-06-reader-features/docs/the-preferences.md).

- **Not lifted:** `MenuItem`, which only the profile menus use (rung 7); `CourseTitle` and
  `TutorsTitle`, which nothing in the mono-repo imports; the card-style switcher and its
  `cardStyles` table, which upstream draws nowhere; the Heroicons set, which `addIcon` writes and
  nothing reads. The theme service still stores a card style, as upstream.
- **The whole message catalogue.** All 433 keys in each of the six languages, upstream's files
  unchanged, rather than only the keys this rung uses: the simpler choice, and no later rung has
  to grow the files again. Rule 0022 proves every language has exactly English's keys and every
  key the source asks for exists.
- **No `services/time`.** The calendar is the course's `calendar.yaml`, read by `course/model`.
  The time service arrives with Tutors Time at rung 10.
- **Companion icons are registered by the reader.** Upstream `services/course` imports
  `ui/themes` to register them; here `registerCompanionIcons` is in `@tutors/themes` and the
  course layout calls it, so no service imports UI.
- **The walls are linked from the Resources page**, as upstream, not from the course navigation.
- **`Card` takes a `children` snippet** for the search page's excerpt and drops `cardLayout`,
  which only the student card reads (rung 8).
- **The Tailwind check for themes reads the themes' stylesheets.** `@tutors/themes` carries no
  utility classes in its TypeScript, so an `@source` check like the components' could not fail;
  the browser test checks that high contrast's own colours reach the page instead. The `@source`
  line is kept, as upstream.
- **Ladder changes to lifted code**, each marked in the source: an unknown display mode or card
  style falls back to its default; the course tree keys nodes by position, not by an id unique
  only among siblings; a tree branch's name starts with its visible text; the wall and search
  pages gain a hidden level-2 heading; the navigation column reads the lab step from the address,
  not from a rune a preloaded step overwrites; the calendar's filter draws one chevron, not two;
  the footer message follows a change of language;
  the code styles ask for `window` rather than SvelteKit's `$app/env`, so Node can import them.
- **The demo fixture gains a calendar**: four weeks, one a break, one with an assessment.

**Measured proof**

- **Rules 0022–0029** in `preferences.feature` and `finding.feature`: six complete catalogues;
  a language changes labels, `lang` and the stored choice; five preferences survive a fresh
  start; eight corrupt stored values start at their defaults; the calendar from `calendar.yaml`
  with the current week marked, and none for a course without one; a course's own companion
  icon; search results that reopen their own object in a course whose id holds `%2F`, carrying
  the words to highlight; every wall linked from the Resources page.
- **Browser** (37 new Playwright tests, 48 in all): every preference across a real reload;
  corrupt storage and cookie on arrival; language, `lang` and reload; axe on course, topic, lab,
  note, talk, wall and search pages and on the calendar, tree and Preferences, each in light,
  dark and high contrast; Preferences, the tree, the calendar and the phone sidebar by keyboard,
  focus returned each time; reduced motion; the theme stylesheets; Ctrl+K and the Resources page
  to a highlighted match; a wall from the search page; `?course=` through the column and tree.
- **Mutations**, each made briefly and reverted, each caught: no fallback for a mode, a card
  style; the theme not stored; no companion icon registration; no `highlight` on results; no
  wall links; a key missing from Irish; `lang` not set by `setLocale`, or by the layout after a
  reload; no calendar button; a service importing the themes; the themes' stylesheets or the
  reduced-motion rules not imported; tree ids by learning-object id; the tree branch's old name;
  no heading on the wall; the step from the rune; no highlight on arrival. One was not caught:
  search ignoring `hide`, because neither fixture hides anything, so Rule 0028 no longer claims it.

**Upstream findings** for the mono-repo: the mode and card-style fallbacks; tree nodes keyed by a
non-unique id; the tree branch's accessible name; heading order on the wall and search pages; the
lab step in the navigation column following a preloaded step; the calendar filter's two chevrons;
English literals in
`LoContextTreeView`, the wall tooltips, a note's "On this page" and the error page; the French
"Aller àu contenu"; `CourseTitle` and `TutorsTitle` unused.
