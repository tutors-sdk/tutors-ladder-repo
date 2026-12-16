/** True when quiz text spans lines, so it may hold paragraphs or a fenced code block. */
export declare function isBlockQuizText(md: string): boolean;
/**
 * Render a question's or an option's text. One-line text renders inline, as it
 * always has; text that spans lines renders as a markdown block through the
 * same renderer and code theme as lab steps, so a fenced code block is
 * highlighted the way the labs highlight it.
 */
export declare function quizTextToHtml(md: string, codeTheme: string): string;
