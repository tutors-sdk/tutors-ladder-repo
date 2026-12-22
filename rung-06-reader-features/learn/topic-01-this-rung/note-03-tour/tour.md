---
icon:
  type: mdi:map-outline
  color: "#167276"
---

# A tour of the code

A reading order through rung 6, from one preference to the browser tests, and the commands to run it.

## Run it first

From the rung's folder, `rung-06-reader-features/`:

```bash
pnpm install
pnpm dev          # build the fixture course, then serve the reader on :5173
pnpm check        # types, layers, dead code and every test
pnpm test:e2e     # build, serve and drive the reader in Chromium
pnpm learn        # build this course with the rung's own tutors program and open it in the reader
```

Open the reader, press Preferences at the top right, and change the theme, the mode, the code style and the language. Reload the page: each choice comes back. Press Ctrl+K or `/` to search. On a lab or a note, the reading width is beside the text.

## Reading order

**1. One preference, end to end.** Start in `src/ui/themes/src/services/themes.svelte.ts`. Read `initDisplay`, then `setDisplayMode`. The first reads `localStorage` when the reader starts; the second checks the value against the modes it offers, stores it, and sets the `dark` class on the page. Then open `src/apps/reader/src/routes/+layout.svelte` to see where `initDisplay` is called, once, for every route.

**2. The tokens behind a theme.** Read `src/ui/themes/src/styles/paper-tokens.css`, then `high-contrast.css`. The first names colours once (`--brand`, `--ink`, `--surface`); the second sets the same kind of variables under `[data-theme="high-contrast"]`. The theme service only changes the `data-theme` attribute; the stylesheet does the rest.

**3. A language.** Read `src/platform/i18n/src/index.ts`: about fifty lines with `t`, `setLocale` and `initLocaleFromCookie`. Then look at the top of `messages/en.ts` and the same keys in `messages/ga.ts`. Then `src/ui/navigation/src/layout/LanguageSwitcher.svelte`, the menu that calls `setLocale`.

**4. The navigation column.** `src/ui/navigation/src/CourseNavigation.svelte`, then `LoContextTree.svelte` and `Calendar.svelte` beside it. The tree draws with `src/ui/primitives/src/components/LoContextTreeView.svelte`. Search these files for "Ladder change": each comment marks a change the ladder made to the code it lifted, such as keying tree nodes by their position rather than by an id that is only unique among siblings, or reading the lab step from the address.

**5. Accessibility helpers.** `src/ui/accessibility/src/focus-trap.ts` is short and worth reading whole: it is what keeps Tab inside an open dialog. `reduced-motion.css` in the themes is the CSS half of honouring the operating system's setting.

**6. Search.** `src/ui/navigation/src/search/resource-search.ts`, then the Resources page in `src/apps/reader/src/routes/(course-reader)/search/[courseid]/+page.svelte`. A result's link is the learning object's route plus `?highlight=<words>`, which the course layout highlights on arrival.

**7. The proof.** Read the Rules in `tests/bdd/features/preferences.feature` and `finding.feature`, then their steps in `tests/bdd/steps/`. Rule 0024 changes every preference, throws away the module cache to stand in for a reload, and checks each comes back. Finish with `tests/e2e/preferences.spec.ts`, where axe and the keyboard tests live.

## The boundaries still hold

`pnpm check:layers` runs dependency-cruiser over `src/` and `tools/`. UI imports point one way (components, then navigation, then primitives, then themes and accessibility), and nothing under `services/` or `platform/` imports the UI. That is why the reader, not the course service, registers a course's own companion icons with the theme service: the mono-repo does it the other way round, and the ladder refuses to copy an import that points the wrong way.

## Where to read more

- `README.md` in the rung's folder: the source layout and how to open another course.
- `docs/the-preferences.md`: every decision on this rung and the reasons for it, ending with what is deliberately crude and which rung fixes it.
- `docs/architecture.md`: C4 and sequence diagrams.
