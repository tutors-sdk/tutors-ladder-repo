import { defineEnvVars } from '@sveltejs/kit/env';
import { ENV_CONTRACT } from './env-contract.js';

/** @type {{ schema: (value: string | undefined) => string | undefined }} */
const optionalString = { schema: (value) => value };

/**
 * Ladder change: anonymous mode is the default. Upstream an unset PUBLIC_ANON_MODE means "sign-in
 * wanted", and the repository's .env.example sets it to TRUE for local work. The ladder's promise is
 * that `pnpm dev` needs nothing, not even a copied .env, so an unset value reads as TRUE, and a
 * signed-in reader says so (`pnpm dev:signed-in` sets PUBLIC_ANON_MODE=FALSE).
 * @type {{ schema: (value: string | undefined) => string }}
 */
const anonymousUnlessSet = { schema: (value) => value ?? 'TRUE' };

// Every variable in the environment contract (./env-contract.js), declared dynamic so the same build is
// configurable at startup, even when built without a .env. The schema stays permissive: a missing
// variable is reported by the startup log, not by a crash.
export const variables = defineEnvVars(
  Object.fromEntries(
    Object.entries(ENV_CONTRACT).map(([name, v]) => {
      const config = name === 'PUBLIC_ANON_MODE' ? anonymousUnlessSet : optionalString;
      return [name, v.public ? { ...config, public: true } : config];
    })
  )
);
