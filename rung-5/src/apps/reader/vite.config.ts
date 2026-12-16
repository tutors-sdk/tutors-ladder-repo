import { sveltekit } from "@sveltejs/kit/vite";
import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

/**
 * The build step, the styling pipeline, and — on Kit 3 — the SvelteKit configuration.
 *
 * Rungs 1 to 3 ran TypeScript straight through Node: type stripping, no bundler, no config.
 * A `.svelte` file is not JavaScript, so rung 4's first version needed Vite; this version
 * also needs Tailwind, because the reader now looks like the real one. The Tailwind Vite
 * plugin compiles `src/app.css` — Tailwind utilities, the typography/forms plugins and the
 * Skeleton themes — into the CSS the build ships. The mono-repo reaches the same place
 * through `@tutors/app-config`'s shared `createViteConfig`; that package is mostly env and
 * secret machinery for server apps, so this rung wires the plugins directly and says so.
 *
 * Kit 3 removed `svelte.config.js`: configuration is the `sveltekit(...)` plugin's options,
 * which is the same shape mono's `createSvelteKitOptions` returns. The static adapter with
 * a `200.html` fallback is what makes this a single-page app — the course arrives at
 * runtime as tutors.json, so there is nothing to prerender, and any path the server does
 * not recognise gets the shell and lets the browser work out the rest: on this rung, the
 * typed routes under (course-reader).
 *
 * `ssr.noExternal` and `ssr.external` mirror mono's lines: workspace packages ship uncompiled
 * source, so Vite must bundle `@tutors/*` into the server build as well as the client one,
 * or the fallback page cannot be generated.
 */
export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter({ pages: "build", assets: "build", fallback: "200.html", strict: false })
    })
  ],
  ssr: {
    noExternal: [/^@tutors\//],
    // jsdom (behind isomorphic-dompurify) reads files relative to its CommonJS module, as in the
    // mono-repo. pdf.js reaches for a native canvas binding on a server, which the bundler cannot
    // load. Neither runs during the build: with ssr off, the fallback page is only the shell.
    external: ["isomorphic-dompurify", "pdfjs-dist"]
  },
  // The PDF viewer loads lazily; discovering these later reloads other open pages during UI tests.
  // They belong to @tutors/ui-components, so they are named through it: bare specifiers do not
  // resolve from this app under pnpm, and Vite skips an include it cannot resolve.
  optimizeDeps: { include: ["@tutors/ui-components > file-saver", "@tutors/ui-components > pdfjs-dist"] }
});
