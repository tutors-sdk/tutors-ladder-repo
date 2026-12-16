import { createViteConfig } from "@tutors/app-config/vite";

/**
 * The build step, the styling pipeline and the SvelteKit configuration, from the config every Tutors
 * app shares (`@tutors/app-config`), as in the mono-repo.
 *
 * Rung 6 wired the plugins here directly, because the shared package was mostly environment and secret
 * machinery for server apps and the reader had no server. Rung 7 gives it one, so the shared config
 * comes back: the Node adapter, the rung's .env, and the table of variables `$app/env` may read
 * (src/env.js). Pages still render in the browser (`ssr = false` in the root layout); the server
 * answers sign-in, GET /actor and /api, and serves the built pages.
 *
 * pdf.js reaches for a native canvas binding on a server, which the bundler cannot load, so it stays
 * external; it never runs there, because no page renders on the server.
 */
export default createViteConfig(import.meta.url, {
  ssr: { external: ["pdfjs-dist"] },
  // The PDF viewer loads lazily; discovering these later reloads other open pages during UI tests.
  // They belong to @tutors/ui-components, so they are named through it: bare specifiers do not
  // resolve from this app under pnpm, and Vite skips an include it cannot resolve.
  optimizeDeps: { include: ["@tutors/ui-components > file-saver", "@tutors/ui-components > pdfjs-dist"] }
});
