import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, mergeConfig } from 'vite';
import { buildIdentity } from './build-identity.js';
import { createSvelteKitOptions } from './svelte.js';

// Workspace packages ship uncompiled .ts/.svelte source, so Vite has to bundle
// them into the server build rather than leave them as external imports.
const NO_EXTERNAL = [/^@tutors\//];

/** The folder holding pnpm-workspace.yaml above `startDir`: the rung's root. Lifted from the mono-repo. */
function findWorkspaceRoot(startDir) {
  let dir = startDir;
  while (dir !== dirname(dir)) {
    if (existsSync(resolve(dir, 'pnpm-workspace.yaml'))) return dir;
    dir = dirname(dir);
  }
  throw new Error(`Could not find pnpm-workspace.yaml above ${startDir}`);
}

/**
 * The Vite config every Tutors app shares: the rung's .env, APP_VERSION from the rung's root
 * package.json, the commit and date `GET /version` answers, the Tailwind and SvelteKit plugins, and the
 * SSR bundling list.
 *
 * Lifted from the mono-repo. Ladder changes: `envDir` is one folder further up, for the reason in
 * svelte.js, and Prometheus's client is not in the external list, because metrics arrive at rung 10.
 * The mono-repo takes APP_VERSION from the app's own package.json, because each of its apps is released
 * on its own; a rung is released as one, with one version, at its root (docs/the-release.md), so the
 * root's is read instead, and a running reader logs and shows the version it was released as. The
 * mono-repo names a build after a hash of its commit; here it is named after a hash of the release
 * (`tutors-rung-7@1.0.0`), as on rungs 4 to 6, so two builds are the same bytes.
 *
 * @param {string} appUrl the calling config's `import.meta.url`, used to find the rung's root
 * @param {import('vite').UserConfig} [overrides] merged over the base with Vite's `mergeConfig` (arrays concatenate)
 * @param {Parameters<typeof createSvelteKitOptions>[0]} [svelteOptions] fixture-specific SvelteKit options
 * @returns {import('vite').UserConfig}
 */
export function createViteConfig(appUrl, overrides = {}, svelteOptions = {}) {
  const root = findWorkspaceRoot(dirname(fileURLToPath(appUrl)));
  const rung = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  const identity = buildIdentity(process.env);
  const buildName = createHash('sha256').update(`${rung.name}@${rung.version}`).digest('hex').slice(0, 16);

  return defineConfig(
    mergeConfig(
      {
        envDir: '../../../',
        define: {
          APP_VERSION: JSON.stringify(rung.version),
          BUILD_REVISION: JSON.stringify(identity.revision),
          BUILD_DATE: JSON.stringify(identity.built)
        },
        plugins: [tailwindcss(), sveltekit(createSvelteKitOptions({ version: { name: buildName }, ...svelteOptions }))],
        ssr: {
          noExternal: NO_EXTERNAL,
          // jsdom reads files relative to its CommonJS module; preserve its Node package and assets.
          external: ['isomorphic-dompurify']
        }
      },
      overrides
    )
  );
}
