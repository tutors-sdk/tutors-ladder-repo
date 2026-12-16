import type { Course, Lab, Note } from "@tutors/model";

/**
 * Service for processing and rendering markdown content
 */
export interface MarkdownService {
  /** Available syntax highlighting themes */
  codeThemes: any;

  setCodeTheme(theme: string, reconvert?: () => void): Promise<void>;
  convertLabToHtml(course: Course, lab: Lab, refreshOnly?: boolean): void;
  convertNoteToHtml(course: Course, note: Note, refreshOnly?: boolean): void;
}
