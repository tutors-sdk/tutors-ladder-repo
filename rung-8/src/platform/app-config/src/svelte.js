import adapterNode from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * The SvelteKit config every Tutors app shares.
 *
 * Lifted from the mono-repo and trimmed to the Node adapter. Upstream `SVELTEKIT_ADAPTER` also picks
 * a static build (for Tutors Studio) or adapter-auto (for Netlify), and the build is named after its
 * commit so two builds of one commit match byte for byte; both are release engineering (rung 10). On
 * the ladder the reader is one Node server: `vite dev` in development, `node build/index.js` after a
 * build.
 *
 * Ladder change: `env.dir` is one folder further up. The reader sits at `src/apps/reader`, the rung-10
 * path, so the rung's root (where `.env` lives) is three folders above it, not two.
 *
 * @param {NonNullable<Parameters<typeof import('@sveltejs/kit/vite').sveltekit>[0]>} [overrides] options replace shared defaults
 * @returns {NonNullable<Parameters<typeof import('@sveltejs/kit/vite').sveltekit>[0]>}
 */
export function createSvelteKitOptions(overrides = {}) {
  return {
    preprocess: vitePreprocess(),

    onwarn(warning, defaultHandler) {
      if (warning.code === 'state_referenced_locally') return;
      defaultHandler(warning);
    },

    adapter: adapterNode(),
    env: { dir: '../../..' },
    ...overrides
  };
}
