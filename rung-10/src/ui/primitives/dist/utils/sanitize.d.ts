export declare function sanitizeHtml(html: string): string;
/**
 * One Marp slide section, sanitized as sanitizeHtml does plus MathJax's container element, whose
 * jax and display attributes Marp's theme CSS selects on. The caller rebuilds the SVG stage
 * around it, since DOMPurify drops HTML inside foreignObject.
 */
export declare function sanitizeMarpSectionHtml(html: string): string;
