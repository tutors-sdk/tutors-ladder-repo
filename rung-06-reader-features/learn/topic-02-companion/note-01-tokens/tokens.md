---
icon:
  type: mdi:palette-swatch
  color: "#6B49A5"
---

# Design tokens and theming

A theme is a set of named decisions. Name them once, and a change of theme is a change of values, not of code.

## The idea

A design token is a named design decision: a colour, a size, a typeface, a spacing step. Instead of writing `#246F78` in forty places, the code writes `var(--brand)`, and `#246F78` is written once, where the token is defined. The name says what the value is *for* ("the brand colour", "the text colour on a surface"), not what it looks like.

Tokens usually come in two layers:

- **Source tokens** say what colours exist: a teal, a dark grey, a light grey.
- **Role tokens** say what each part of the page uses: the text, the canvas, the focus ring, a warning.

The roles point at the sources. A theme is then a different mapping from roles to values. Dark mode keeps the roles and swaps the values; a high-contrast theme keeps the roles and pushes the values apart. The components never change, because they only ever asked for a role.

## On CSS

In a browser, tokens are usually CSS custom properties, and a theme is a selector that redefines them:

```css
:root                         { --ink: #202020; --surface: #FFFFFF; }
[data-theme="high-contrast"]  { --base-font-color: #000000; }
```

Switching theme is then one line of script: set an attribute on the root element, and the cascade does the rest. No component re-renders, and no stylesheet is fetched.

## On this rung

The reader's tokens are in `src/ui/themes/src/styles/paper-tokens.css`. Its own comment calls the first block "exact native tokens" from the design tool, and the roles that depend on light or dark follow below. Each Tutors theme (`tutors.css`, `classic.css`, `dyslexia.css`, `high-contrast.css`) is a block under `[data-theme="…"]`. The theme service sets that attribute, and adds or removes the `dark` class for the mode:

```ts
document.documentElement.setAttribute("data-theme", this.currentTheme.value);
```

Further down the same file, a role is built from a pair of sources with CSS's `light-dark()` function: `--color-primary-500` is `light-dark(var(--type-primary-light), var(--type-primary-dark))`, so the mode alone decides which one is drawn.

Not every colour in the reader is a token yet. The colours of each kind of card (a lab's red border, a talk's gold) are a table of hex values in `src/ui/themes/src/styles/lo-colours.ts`, read through `loTypeColour(type)`. They are the same in every theme, and dark mode only darkens the pastel fill with `color-mix()`. Comparing that table with `paper-tokens.css` is a good way to see what tokens buy.

## Two things to watch

**Contrast is a property of a pair.** A text colour is not accessible or inaccessible on its own; it is accessible against a background. When a theme changes one, it must check the other. The reader's high-contrast theme states its target in a comment: 7:1 or better, which is WCAG's level AAA for normal text. The browser tests run axe in light, dark and high contrast for that reason.

**A theme needs its classes generated.** Tailwind generates only the utility classes it finds in the files named by `@source`. Forget a folder and the markup is right and the page is unstyled, and no unit test can see it. On this rung the browser test checks that high contrast's own colours reach the page.

## Read further

- W3C Design Tokens Community Group, *Design Tokens Format Module* (draft specification).
- MDN Web Docs, "Using CSS custom properties (variables)".
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, success criteria 1.4.3 (Contrast, Minimum) and 1.4.6 (Contrast, Enhanced).
- Brad Frost, *Atomic Design* (2016).
