---
icon:
  type: mdi:palette
  color: "#246F78"
---

# Rung 6: The reader adapts to its reader

A small course about rung 6 of the Tutors ladder: themes, light and dark, a code style, a reading width and six languages, each kept in the browser and read back on the next visit; a course tree, a calendar and search; and the accessibility checks that hold it all together. The second topic is the ideas behind the rung: design tokens and theming, internationalisation, accessibility, and client-side state that has to survive a release.

This course is built by the rung's own program. From the rung's folder, `pnpm learn:build` builds it into `learn/html/` and `learn/json/`, and `tests/unit/learn.test.ts` holds that it builds and validates. `pnpm learn` does the same, then opens the course in this rung's reader.
