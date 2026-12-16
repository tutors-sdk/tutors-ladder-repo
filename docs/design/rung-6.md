# Rung 6 design: theming, settings, tree and calendar

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** can the reader adapt to its reader? **Adds:** design tokens, persisted
preferences, message catalogues, accessible navigation.

```text
rung-6/src/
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
