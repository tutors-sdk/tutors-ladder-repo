---
icon:
  type: mdi:human
  color: "#6B49A5"
---

# Accessibility

A page is accessible when people who see, hear, move or read differently can still use it. Much of that can be checked by a machine, and the rest needs a keyboard and a person.

## The standard

The Web Content Accessibility Guidelines (WCAG), published by the W3C, are the reference most law and policy points to. They are organised under four principles, often remembered as POUR:

- **Perceivable.** Text alternatives for images, enough contrast, content that does not depend on colour alone.
- **Operable.** Everything works by keyboard, focus is visible and moves in a sensible order, nothing flashes or moves that cannot be stopped.
- **Understandable.** The page says what language it is in, labels say what controls do, behaviour is predictable.
- **Robust.** Markup that assistive technology can read: real buttons, real headings, names that match what is shown.

Each guideline has success criteria at three levels, A, AA and AAA. AA is the usual target.

## What a machine can check

Tools such as axe-core load a page and test it against rules derived from WCAG: missing names, broken heading order, colour contrast, duplicate ids, ARIA used wrongly. They are fast and catch a large share of real faults, but not all: a tool can tell that an image has alternative text, not that the text is right.

On this rung `tests/e2e/preferences.spec.ts` runs axe in Chromium, through `@axe-core/playwright`, on the course, topic, lab, note, talk, wall and search pages, and on the calendar, the tree and the Preferences menu, each in light, dark and high contrast. Colour contrast changes with the theme, so one pass is not enough.

axe found three faults in the code the rung lifted, and each says something general:

- A tree branch was named "Show or hide contents: …" while showing the unit's title. Someone driving the page by voice says what they see, so the accessible name must start with the visible text (WCAG 2.5.3, Label in Name).
- The wall and search pages went from a level-1 heading straight to level-3 card titles. Screen reader users move by headings, and a skipped level suggests something is missing. Each page gained a visually hidden level-2 heading.
- The calendar dialog failed on contrast, which turned out to be axe measuring it while it faded in. The suite now waits for animations to finish. A tool's result is evidence, not a verdict.

## What needs a keyboard

The same browser suite drives Preferences, the course tree, the calendar and the phone's sidebar with the keyboard alone, and checks that focus goes back to the button that opened each one. Two helpers in `src/ui/accessibility/` support this: `trapFocus` keeps Tab inside an open dialog (WCAG 2.4.3, Focus Order), and `announce` speaks a change through a live region to a screen reader.

## Motion

Some people are made unwell by animation and set "reduce motion" in their operating system. CSS sees that as the `prefers-reduced-motion` media query. The themes' `reduced-motion.css` shortens every transition and animation to almost nothing (not to none, so code that waits for `transitionend` still runs), and `prefersReducedMotion` in `@tutors/a11y` tells script-driven motion the same thing. A browser test checks that transitions stop.

## Read further

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*.
- W3C, *ARIA Authoring Practices Guide*, especially its patterns for tree views, menus and dialogs.
- Deque Systems, axe-core documentation and rule descriptions.
- MDN Web Docs, the Accessibility section.
