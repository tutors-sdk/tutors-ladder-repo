/**
 * `$app/env/public`, for the tests: the public variables the reader's code reads, which a test sets.
 *
 * SvelteKit makes this module up from src/env.js for an app it builds; a test runs the same code
 * without SvelteKit, so vitest.config.ts and tsconfig.json point the name here. The values start as a
 * reader that nobody configured: anonymous, as `pnpm dev` is (src/platform/app-config/src/env.js).
 * Exports are live bindings, so code that did `import * as env` sees a later `setPublicEnv`.
 */
export let PUBLIC_ANON_MODE: string | undefined = "TRUE";
export let PUBLIC_SUPABASE_URL: string | undefined;
export let PUBLIC_SUPABASE_ANON_KEY: string | undefined;
export let PUBLIC_READER_ORIGIN: string | undefined;
export let PUBLIC_LIVE_ORIGIN: string | undefined;

export interface PublicEnv {
  PUBLIC_ANON_MODE?: string;
  PUBLIC_SUPABASE_URL?: string;
  PUBLIC_SUPABASE_ANON_KEY?: string;
  PUBLIC_READER_ORIGIN?: string;
  PUBLIC_LIVE_ORIGIN?: string;
}

/** Replace every public variable: those not named become unset, except anonymous mode, which defaults to TRUE. */
export function setPublicEnv(values: PublicEnv): void {
  PUBLIC_ANON_MODE = values.PUBLIC_ANON_MODE ?? "TRUE";
  PUBLIC_SUPABASE_URL = values.PUBLIC_SUPABASE_URL;
  PUBLIC_SUPABASE_ANON_KEY = values.PUBLIC_SUPABASE_ANON_KEY;
  PUBLIC_READER_ORIGIN = values.PUBLIC_READER_ORIGIN;
  PUBLIC_LIVE_ORIGIN = values.PUBLIC_LIVE_ORIGIN;
}
