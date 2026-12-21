/**
 * Re-exports theme service and types for easier imports
 * @module
 *
 * Lifted from the mono-repo's `@tutors/themes`, less `cardStyles`: nothing in the mono-repo reads
 * that table (its only consumer, the card style switcher, is mounted nowhere), so it is not lifted.
 */

export { themeService } from "./services/themes.svelte.ts";
export { registerCompanionIcons } from "./services/companion-icons.ts";
export type { CardDetails } from "./types.ts";

export { loTypeColour } from "./styles/lo-colours.ts";
export type { LoColour } from "./styles/lo-colours.ts";
