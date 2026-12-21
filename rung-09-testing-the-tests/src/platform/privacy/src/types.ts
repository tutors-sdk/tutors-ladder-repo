/**
 * Ladder change: upstream `ConsentCategory` is a TypeScript `enum`. The ladder runs TypeScript through
 * Node's type stripping, which only erases syntax and cannot emit an enum's object, so it is a
 * constant object and a type of its values. Every use reads the same: `ConsentCategory.Analytics`.
 */
export const ConsentCategory = {
  Essential: "essential",
  Analytics: "analytics",
  Presence: "presence"
} as const;
export type ConsentCategory = (typeof ConsentCategory)[keyof typeof ConsentCategory];

export interface ConsentPreferences {
  [ConsentCategory.Essential]: true;
  [ConsentCategory.Analytics]: boolean;
  [ConsentCategory.Presence]: boolean;
}

export interface ConsentState {
  granted: boolean;
  preferences: ConsentPreferences;
  timestamp: string;
  version: number;
}
