import type { Lo } from "@tutors/tutors-model-lib";
export type ResourceResult = {
    lo: Lo;
    href: string;
    excerpt: string;
    score: number;
};
/** The distinct words of a query, lower-cased. A result must contain every one of them. */
export declare function searchTerms(query: string): string[];
/** A case-insensitive pattern for any of the words, longest first so "arrays" wins over "array". */
export declare function termsPattern(terms: string[]): RegExp | null;
/**
 * Search titles, summaries and authored text. A resource matches when it holds every word of the query, in any
 * order; a lab step's match counts for its lab and links to the step. Results are ranked by score (see scoreOf)
 * and otherwise keep course order.
 */
export declare function findResources(los: Lo[], query: string, type: string, visible: (lo: Lo) => boolean): ResourceResult[];
/** Split text around case-insensitive occurrences of the query's words so they can be marked without raw HTML. */
export declare function highlightParts(text: string, query: string): {
    text: string;
    match: boolean;
}[];
/** A result's link, carrying the query so the page it opens can scroll to and highlight the match. */
export declare function withHighlight(href: string, query: string): string;
/**
 * Highlight every occurrence of the query's words inside root (CSS Custom Highlight API, so the page's DOM is
 * untouched) and scroll the first match in the content (.prose, else anywhere) to the middle of the screen.
 * Returns false when nothing on the page matches.
 */
export declare function highlightMatches(root: HTMLElement, query: string, behavior?: ScrollBehavior, onlyIfOffscreen?: boolean): boolean;
/**
 * Highlight the query's words and scroll to the first match, then again as the page settles: diagrams and other
 * late-rendered content push the match down after the first scroll. It stops as soon as the reader scrolls, taps
 * or presses a key, so it never pulls them back.
 */
export declare function revealMatches(root: HTMLElement, query: string, behavior?: ScrollBehavior): void;
