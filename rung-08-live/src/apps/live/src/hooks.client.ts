import type { HandleClientError } from "@sveltejs/kit/hooks";
import log, { setAppName } from "@tutors/logger";

/**
 * Browser hooks for Tutors Live, loaded once per page load: unhandled promise rejections are logged,
 * and unexpected errors show a generic 500 message. Lifted from the mono-repo, less the transport that
 * batches warnings and errors to the database's app_errors table (rung 10), as in the reader.
 */
setAppName("tutors-live");

window.addEventListener("unhandledrejection", (event) => {
  log.error("Unhandled promise rejection", {
    reason: event.reason instanceof Error ? event.reason.message : String(event.reason),
    stack: event.reason instanceof Error ? event.reason.stack : undefined
  });
});

export const handleError: HandleClientError = ({ kind, error }) => {
  if (kind !== "unknown") return;
  log.error("Client error:", error instanceof Error ? error : { details: error });
  return {
    status: 500,
    message: "An unexpected error occurred"
  };
};
