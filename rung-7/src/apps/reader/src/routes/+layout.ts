import * as publicEnv from "$app/env/public";
import { rootData } from "../lib/root-data.ts";
import type { LayoutLoad } from "./$types.js";

// Every reader page renders in the browser, as on rung 6: the course arrives at runtime as tutors.json,
// so there is nothing for the server to draw. The server this rung adds answers the sign-in routes,
// GET /actor and /api, and serves the built pages; it renders none of them.
export const prerender = false;
export const ssr = false;

/**
 * The root layout's data: the language from its cookie, as on rung 6, and now who is signed in, from
 * GET /actor. Lifted from the mono-repo's root load, which hands both to `rootData`. The load is
 * universal, not a server load: it runs in the browser, so an anonymous reader asks no server at all.
 */
export const load: LayoutLoad = ({ fetch }) =>
  rootData({
    anonymous: publicEnv.PUBLIC_ANON_MODE?.trim().toUpperCase() === "TRUE",
    cookie: typeof document === "undefined" ? "" : document.cookie,
    fetch
  });
