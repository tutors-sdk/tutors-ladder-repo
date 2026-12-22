---
icon:
  type: mdi:format-list-bulleted
  color: "#167276"
---

# What rung 6 adds

The reader stops being the same page for everyone: preferences, six languages, a navigation column, a calendar and search.

## The question

Rung 5 gave every kind of learning object its own typed route, so every card on a course page went somewhere. Rung 6 asks a different question: can the reader adapt to the person reading? Each new piece of code answers part of it.

## Three new packages

The rung adds three packages, each at the path it keeps in the mono-repo (rung 10):

```text
src/
├─ ui/themes/            theme service, icon set, type colours and theme stylesheets
├─ ui/accessibility/     focus trap, announcements, reduced motion
└─ platform/i18n/        message catalogues in six languages, and t()
```

- **`src/ui/themes/`** holds the theme service (`src/services/themes.svelte.ts`), which sets the theme, light or dark, the card style and the reading width, and stores each one. Its stylesheets under `src/styles/` are the Tutors themes (tutors, classic, dyslexia and high contrast), the design tokens they read (`paper-tokens.css`) and the rules for reduced motion. The reader's `app.css` adds Skeleton's three themes (cerberus, terminus and rose), so the Preferences menu offers seven.
- **`src/ui/accessibility/`** holds three small helpers: `trapFocus` keeps the keyboard inside an open dialog or menu, `announce` speaks a change to a screen reader, and `reduced-motion.svelte.ts` reports the operating system's "reduce motion" setting to code that animates.
- **`src/platform/i18n/`** holds six catalogues (English, French, German, Italian, Spanish and Irish) with the same 433 keys each, and the function `t(key)` that looks a key up in the chosen language.

## The navigation grows

`src/ui/navigation/` gains the mono-repo's course navigation column (`CourseNavigation.svelte`), the Preferences menu (`LayoutMenu.svelte`) with a switcher for theme, appearance, code style and language under `layout/`, the course tree (`LoContextTree.svelte`), the calendar (`Calendar.svelte`) and the search palette (`buttons/SearchButton.svelte`, which searches with `search/resource-search.ts`). `src/ui/primitives/` gains `Menu`, `Sidebar` and the tree view the course tree draws with.

The reader gains one route: the Resources page at `src/apps/reader/src/routes/(course-reader)/search/[courseid]/`, which searches the course with type filters and links each wall. The walls existed on rung 5 but nothing linked to them.

The calendar is the course's own `calendar.yaml`. The generator already copied it into `tutors.json`, and `src/course/model/` turns it into weeks with the current one marked. No new service is needed.

## Five stored preferences

| Preference | Where it is kept | Default |
|---|---|---|
| theme | `localStorage.theme` | `tutors` |
| light or dark | `localStorage.modeCurrent` | `light` |
| reading width | `localStorage.fullWidthReading` | standard |
| code style | `localStorage.codeTheme` | `auto` |
| language | the `locale` cookie | `en` |

Each is read back when the reader starts. A stored value that the reader does not offer falls back to its default.

## The proof

Eight new Rules, 0022 to 0029, in `tests/bdd/features/preferences.feature` and `tests/bdd/features/finding.feature`: complete catalogues, a language that changes labels and the page's `lang`, preferences that survive a fresh start, corrupt values that start at their defaults, the calendar, a course's own companion icon, search results that reopen their own page, and every wall linked. The browser suite in `tests/e2e/preferences.spec.ts` adds a real reload, axe on every kind of page in light, dark and high contrast, and the keyboard through Preferences, the tree, the calendar and the phone's sidebar.

The full account is `docs/the-preferences.md` in the rung's folder.
