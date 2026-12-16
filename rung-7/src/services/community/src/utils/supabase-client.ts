import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as env from "$app/env/public";
import log, { withRequestId, withTimeout } from "@tutors/logger";

/**
 * The anonymous database client: the one place browser code may hold a database client, and it holds
 * only the public key. Row-level security decides what that key may do, and on this rung it may read
 * two tables: the content locks and the public course catalogue (operate/supabase/migrations). Every
 * write goes through the reader's server (`@tutors/data-api`).
 *
 * Lifted from the mono-repo's `community/src/utils/supabase-client.ts` and trimmed to the client.
 * Upstream the same file also reads and writes presence, Live's latest activity, the student record
 * and learning events; presence and Live arrive at rung 8, analytics at rung 10, and the student
 * record is `/api/me`, which `@tutors/connect` calls through the data API directly.
 */
export let supabase: SupabaseClient;

// Configuration is read at runtime. The client is only created when the app is
// not in anonymous mode AND a URL and key are present, so an unconfigured
// environment (including the SvelteKit build analysis step, which imports
// server modules with no env) degrades to "no Supabase" instead of throwing.
const supabaseConfigured = Boolean(env.PUBLIC_SUPABASE_URL && env.PUBLIC_SUPABASE_ANON_KEY);

if (env.PUBLIC_ANON_MODE !== "TRUE") {
  if (supabaseConfigured) {
    // On the server, calls made while serving a request carry its x-request-id; in the browser this is plain fetch.
    supabase = createClient(env.PUBLIC_SUPABASE_URL!, env.PUBLIC_SUPABASE_ANON_KEY!, { global: { fetch: withTimeout(withRequestId()) } });
  } else {
    log.warn("Supabase is not configured (PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY missing); running without it");
  }
}
