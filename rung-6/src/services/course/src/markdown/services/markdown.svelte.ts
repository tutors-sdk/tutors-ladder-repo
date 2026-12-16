/**
 * Markdown processing service with syntax highlighting support.
 * Code is highlighted by Shiki, which loads on demand (code-highlighter.ts).
 * Handles markdown conversion for labs and notes.
 *
 * Trimmed from the mono-repo: converting notebooks (rung 8).
 */

import type { Course, Lab, Note } from "@tutors/model";
import { convertMdToHtml, filter, markdownIt } from "@tutors/model";
import type { MarkdownService } from "../types.ts";
import { courseProtocolOf } from "../../course/services/lo-tree.ts";
import { codeThemes, currentCodeTheme, isCodeTheme, AUTO_CODE_THEME } from "./code-themes.ts";
import { prepareCodeTheme } from "./code-highlighter.ts";

export { currentCodeTheme };

/** The value of `title="..."` in a fence's info string (Rule 0827). */
const TITLE = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/;

const defaultFence = markdownIt.renderer.rules.fence!;
markdownIt.renderer.rules.fence = (tokens: any, idx: any, options: any, env: any, self: any) => {
  const token = tokens[idx];
  if (token.info.trim() === "mermaid") {
    const escaped = token.content.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<div class="mermaid">${escaped}</div>`;
  }
  const code = defaultFence(tokens, idx, options, env, self);
  const title = TITLE.exec(token.info);
  if (!title) return code;
  const caption = escapeHtml(title[1] ?? title[2]);
  return `<figure class="code-block"><figcaption class="code-block-title">${caption}</figcaption>${code.trimEnd()}</figure>\n`;
};

export const markdownService: MarkdownService = {
  /** Available syntax highlighting themes */
  codeThemes: codeThemes,

  /**
   * Sets and persists the code style, after downloading its colours (Rule 0832). A name the
   * reader does not offer falls back to Match light/dark.
   * @param theme - Code style to set
   * @param reconvert - Converts cached pages again; it runs in the same task as the change of
   *   style, so pages keyed on the style re-render with the new HTML rather than the old.
   */
  async setCodeTheme(theme: string, reconvert?: () => void): Promise<void> {
    const chosen = isCodeTheme(theme) ? theme : AUTO_CODE_THEME;
    await prepareCodeTheme(chosen);
    currentCodeTheme.value = chosen;
    localStorage.codeTheme = chosen;
    reconvert?.();
  },

  /**
   * Converts lab markdown content to HTML
   * Processes the individual steps; the summary is converted once when the Lo tree is built
   * @param course - Course containing the lab
   * @param lab - Lab to convert
   * @param refreshOnly - If true, skips URL processing
   */
  convertLabToHtml(course: Course, lab: Lab, refreshOnly: boolean = false) {
    const url = lab.route.replace(`/lab/${course.courseId}`, course.courseUrl);
    lab?.los?.forEach((step) => {
      if (course.courseUrl && !refreshOnly) {
        step.contentMd = filter(step.contentMd, url, courseProtocolOf(course));
      }
      step.contentHtml = convertMdToHtml(step.contentMd, currentCodeTheme.value);
      step.parentLo = lab;
      step.type = "step";
    });
  },

  /**
   * Converts note markdown content to HTML
   * @param course - Course containing the note
   * @param note - Note to convert
   * @param refreshOnly - If true, skips URL processing
   */
  convertNoteToHtml(course: Course, note: Note, refreshOnly: boolean = false) {
    const url = note.route.replace(`/note/${course.courseId}`, course.courseUrl);
    if (!refreshOnly) {
      note.contentMd = filter(note.contentMd, url, courseProtocolOf(course));
    }
    note.contentHtml = convertMdToHtml(note.contentMd, currentCodeTheme.value);
  }
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
