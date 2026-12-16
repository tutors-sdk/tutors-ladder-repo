/* global APP_VERSION */
/**
 * Server hooks for Tutors Live, loaded by SvelteKit in each server process. Every request runs through
 * the request logger (x-request-id and one JSON completion line) and the security headers below. No
 * sign-in runs here: Live reads only what the public key may read, as upstream. Unexpected errors are
 * logged with their request and answered with a generic 500 message.
 *
 * Lifted from the mono-repo, less the Prometheus metrics hook and the process hooks that make every
 * stray console line JSON (rung 10, with the rest of operations), as in the reader.
 */
import type { Handle, HandleServerError, ServerInit } from "@sveltejs/kit/hooks";
import { sequence } from "@sveltejs/kit/hooks";
import * as env from "$app/env/private";
import * as publicEnv from "$app/env/public";
import { missingVariables } from "@tutors/app-config/env-contract";
import log, { createRequestLogger, logRequestError, logServiceStart, setAppName } from "@tutors/logger";
import { announceClock } from "@tutors/runtime";

setAppName("tutors-live");

export const init: ServerInit = async () => {
  logServiceStart({ version: APP_VERSION });
  announceClock(log);
  // One error naming every variable this deployment needs and lacks.
  const missing = missingVariables("live", { ...publicEnv, ...env });
  if (missing.length > 0) log.error("Environment incomplete: set the missing variables in this deployment (see .env.example), or set PUBLIC_ANON_MODE=TRUE where sign-in is not wanted", { missing });
};

const securityHeaders: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
};

export const handle = sequence(createRequestLogger(), securityHeaders);

export const handleError: HandleServerError = ({ kind, error, event }) => {
  if (kind !== "unknown") return;
  logRequestError({ error, event, status: 500, message: "Internal Error" });
  return {
    status: 500,
    message: "An unexpected error occurred"
  };
};
