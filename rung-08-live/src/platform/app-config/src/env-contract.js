/**
 * The environment contract: every variable a Tutors app reads through `$app/env`, and, for each app,
 * whether a deployment needs it. One table, read by two things on this rung:
 *
 *   - env.js declares these variables to SvelteKit (so code can only read a variable listed here);
 *   - each app's server `init` logs one error naming any required variable that is missing.
 *
 * Lifted from the mono-repo and trimmed to the two apps rung 8 has, the reader and Tutors Live, and to
 * the variables they read. Upstream the table also serves the catalogue, Time and the validator, the
 * readiness route `/healthz` and the deployment checks (`pnpm check:env`), which arrive with operations
 * at rung 10, and it lists the Moodle, PDF, Time and other cross-app variables of features later rungs
 * bring. Live reads only public variables: it signs nobody in and writes nothing.
 *
 * Levels, per app:
 *   required   needed in every deployment.
 *   signed-in  needed unless PUBLIC_ANON_MODE=TRUE: anonymous mode runs without a database and sign-in.
 *   optional   the app runs without it: a default applies, or the feature it switches on stays off.
 */

/** @typedef {'reader' | 'live'} App */
/** @typedef {'required' | 'signed-in' | 'optional'} Level */
/** @typedef {{ public?: boolean, secret?: boolean, apps: Partial<Record<App, Level>> }} Variable */

/** @type {Readonly<Record<string, Variable>>} */
export const ENV_CONTRACT = {
  PUBLIC_ANON_MODE: { public: true, apps: { reader: 'optional', live: 'optional' } },
  PUBLIC_SUPABASE_URL: { public: true, apps: { reader: 'signed-in', live: 'signed-in' } },
  PUBLIC_SUPABASE_ANON_KEY: { public: true, apps: { reader: 'signed-in', live: 'signed-in' } },
  // Cross-app links; each defaults to the production host (src/ui/primitives/src/utils/site-urls.ts).
  PUBLIC_READER_ORIGIN: { public: true, apps: { reader: 'optional', live: 'optional' } },
  PUBLIC_LIVE_ORIGIN: { public: true, apps: { reader: 'optional', live: 'optional' } },
  PRIVATE_AUTH_GITHUB_ID: { secret: true, apps: { reader: 'signed-in' } },
  PRIVATE_AUTH_GITHUB_SECRET: { secret: true, apps: { reader: 'signed-in' } },
  PRIVATE_AUTH_SECRET: { secret: true, apps: { reader: 'signed-in' } },
  // Without it every authenticated /api route answers 503.
  PRIVATE_SUPABASE_SERVICE_ROLE_KEY: { secret: true, apps: { reader: 'signed-in' } },
  PRIVATE_COURSE_HOSTS: { apps: { reader: 'optional' } },
  PRIVATE_TUTORS_ADMINS: { apps: { reader: 'optional' } }
};

/** @param {string | undefined} value */
const isSet = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * Whether these values run the app anonymously: PUBLIC_ANON_MODE is exactly TRUE. The Supabase client
 * and connect compare the exact string, so "true" or " TRUE" is not anonymous for them, and must not
 * excuse the sign-in variables here either.
 * @param {Record<string, string | undefined>} values
 */
export function isAnonymous(values) {
  return values.PUBLIC_ANON_MODE === 'TRUE';
}

/**
 * The variables `app` needs in a deployment with these values: every "required" one, and the
 * "signed-in" ones unless the values turn anonymous mode on. Sorted by name.
 * @param {App} app
 * @param {Record<string, string | undefined>} values
 * @returns {string[]}
 */
export function requiredVariables(app, values) {
  const anonymous = isAnonymous(values);
  return Object.entries(ENV_CONTRACT)
    .filter(([, v]) => v.apps[app] === 'required' || (v.apps[app] === 'signed-in' && !anonymous))
    .map(([name]) => name)
    .sort();
}

/**
 * The variables `app` needs that are unset or blank in `values`. Names only, never values.
 * @param {App} app
 * @param {Record<string, string | undefined>} values
 * @returns {string[]}
 */
export function missingVariables(app, values) {
  return requiredVariables(app, values).filter((name) => !isSet(values[name]));
}
