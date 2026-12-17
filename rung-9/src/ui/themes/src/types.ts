/**
 * Core type definitions for the Tutors application.
 * Defines interfaces for services, data models, and user interactions.
 *
 * Trimmed from the mono-repo: a card can also show a student's activity (`student`, which nothing
 * sets: Tutors Live draws students with StudentCard) or a metric and an extra summary line (the Time views, rung 10).
 */

import type { IconType } from "@tutors/model";

/**
 * Collection of icon definitions
 */
export type IconLib = Record<string, IconType>;

/**
 * Theme definition with icons
 */
export type Theme = {
  name: string; // Theme name
  icons: IconLib; // Theme icons
};

/** Card style type for display options */
export type CardStyleType = "portrait" | "landscape" | "circular";

/**
 * Display information for course/topic/lab cards
 */
export interface CardDetails {
  route: string;
  title?: string;
  type: string;
  summary?: string;
  icon?: IconType;
  img?: string;
  video?: string;
}

/**
 * Service for theme management and icon customization
 */
export interface ThemeService {
  /** Available themes with their icon libraries */
  themes: Theme[];
  /** current theme */
  currentTheme: any;
  lightMode: any;
  cardStyle: { value: CardStyleType };
  /** Lab and note text fills the reading panel instead of keeping a comfortable line length */
  fullWidthReading: { value: boolean };

  initDisplay(forceTheme?: string, forceMode?: string): void;
  setDisplayMode(mode: string): void;
  toggleDisplayMode(): void;
  setTheme(theme: string): void;
  setCardStyle(style: string): void;
  setFullWidthReading(full: boolean): void;
  getIcon(type: string): IconType;
  addIcon(type: string, icon: IconType): void;
  getTypeColour(type: string): string;
}
