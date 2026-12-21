/**
 * `$app/env/private`, for the tests: the server's own variables, which a test sets. See
 * app-env-public.ts for why the name points here. Nothing in the browser may import the real module;
 * .dependency-cruiser.cjs holds the reader to that.
 */
export let PRIVATE_AUTH_GITHUB_ID: string | undefined;
export let PRIVATE_AUTH_GITHUB_SECRET: string | undefined;
export let PRIVATE_AUTH_SECRET: string | undefined;
export let PRIVATE_SUPABASE_SERVICE_ROLE_KEY: string | undefined;
export let PRIVATE_COURSE_HOSTS: string | undefined;
export let PRIVATE_TUTORS_ADMINS: string | undefined;

export interface PrivateEnv {
  PRIVATE_AUTH_GITHUB_ID?: string;
  PRIVATE_AUTH_GITHUB_SECRET?: string;
  PRIVATE_AUTH_SECRET?: string;
  PRIVATE_SUPABASE_SERVICE_ROLE_KEY?: string;
  PRIVATE_COURSE_HOSTS?: string;
  PRIVATE_TUTORS_ADMINS?: string;
}

/** Replace every private variable: those not named become unset. */
export function setPrivateEnv(values: PrivateEnv): void {
  PRIVATE_AUTH_GITHUB_ID = values.PRIVATE_AUTH_GITHUB_ID;
  PRIVATE_AUTH_GITHUB_SECRET = values.PRIVATE_AUTH_GITHUB_SECRET;
  PRIVATE_AUTH_SECRET = values.PRIVATE_AUTH_SECRET;
  PRIVATE_SUPABASE_SERVICE_ROLE_KEY = values.PRIVATE_SUPABASE_SERVICE_ROLE_KEY;
  PRIVATE_COURSE_HOSTS = values.PRIVATE_COURSE_HOSTS;
  PRIVATE_TUTORS_ADMINS = values.PRIVATE_TUTORS_ADMINS;
}
