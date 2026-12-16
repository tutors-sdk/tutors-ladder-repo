import { initLocaleFromCookie } from "@tutors/i18n";
import type { LayoutLoad } from "./$types.js";

// No server, no prerender: the reader fetches its course in the browser and works out the
// rest. `ssr = false` is what makes this a single-page app rather than a SvelteKit site.
export const prerender = false;
export const ssr = false;

/**
 * The language the reader chose, from its cookie. Upstream the root load also asks the server who is
 * signed in (`rootData`, rung 7); the locale is the part that needs no server, and it is worked out
 * the same way, in the browser.
 */
export const load: LayoutLoad = () => ({ locale: initLocaleFromCookie(typeof document === "undefined" ? "" : document.cookie) });
