/**
 * The code style the reader draws code in. Upstream this file also lists every Shiki theme as a
 * choice for the student and remembers the one they picked (Rules 0829-0832); choosing a style is
 * a setting, and settings arrive with rung 6. Until then every course draws code in the default
 * style, Match light/dark, which needs only its two themes downloaded.
 */

import { rune } from "@tutors/runes";

/** The code style that follows the page: light code on a light page, dark code on a dark one. */
export const AUTO_CODE_THEME = "auto";

/** The pair Match light/dark uses. Ayu Dark was the reader's only default before it. */
export const AUTO_CODE_THEME_PAIR = { light: "github-light", dark: "ayu-dark" } as const;

/** The Shiki themes a code style needs downloaded. */
export function themesFor(name: string): string[] {
  return name === AUTO_CODE_THEME ? [AUTO_CODE_THEME_PAIR.light, AUTO_CODE_THEME_PAIR.dark] : [name];
}

/** Currently selected code style */
export const currentCodeTheme = rune(AUTO_CODE_THEME);
