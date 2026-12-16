// No server, no prerender: the reader fetches its course in the browser and works out the
// rest. `ssr = false` is what makes this a single-page app rather than a SvelteKit site.
export const prerender = false;
export const ssr = false;
