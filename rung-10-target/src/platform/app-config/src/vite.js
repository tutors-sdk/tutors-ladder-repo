import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, mergeConfig } from 'vite';
import { createSvelteKitOptions } from './svelte.js';

// Workspace packages ship uncompiled .ts/.svelte source, so Vite has to bundle
// them into the server build rather than leave them as external imports.
const NO_EXTERNAL = [/^@tutors\//];

function findWorkspaceRoot(startDir) {
  let dir = startDir;
  while (dir !== dirname(dir)) {
    if (existsSync(resolve(dir, 'pnpm-workspace.yaml'))) return dir;
    dir = dirname(dir);
  }
  throw new Error(`Could not find pnpm-workspace.yaml above ${startDir}`);
}

/**
 * The Vite config every Tutors app shares: the repo-root .env, APP_VERSION from
 * the app's own package.json, the Tailwind and SvelteKit plugins, and the SSR
 * bundling list.
 *
 * @param {string} appUrl the calling config's `import.meta.url`, used to find the app's package.json
 * @param {import('vite').UserConfig} [overrides] merged over the base with Vite's `mergeConfig` (arrays concatenate)
 * @param {Parameters<typeof createSvelteKitOptions>[0]} [svelteOptions] fixture-specific SvelteKit options
 * @returns {import('vite').UserConfig}
 */
export function createViteConfig(appUrl, overrides = {}, svelteOptions = {}) {
  const file = fileURLToPath(new URL('package.json', appUrl));
  const workspaceRoot = findWorkspaceRoot(dirname(file));
  const pkg = JSON.parse(readFileSync(file, 'utf8'));

  return defineConfig(
    mergeConfig(
      {
        // Apps are nested at different depths in the concern-first rung. Find the
        // workspace root instead of assuming the mono repo's `apps/<app>` layout.
        envDir: workspaceRoot,
        define: {
          APP_VERSION: JSON.stringify(pkg.version)
        },
        plugins: [
          tailwindcss(),
          sveltekit(createSvelteKitOptions({ env: svelteOptions.env ?? { dir: workspaceRoot }, ...svelteOptions }))
        ],
        ssr: {
          noExternal: NO_EXTERNAL,
          // jsdom reads files relative to its CommonJS module; preserve its Node package and assets.
          // Keep prom-client's OpenTelemetry require visible to Netlify's function tracer.
          external: ['isomorphic-dompurify', '@prometheus-io/client']
        }
      },
      overrides
    )
  );
}
