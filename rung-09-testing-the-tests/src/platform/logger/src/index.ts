/**
 * Public entry point of @tutors/logger, the structured logger used by every app and package.
 * The default export is the shared logger; on the server LOG_LEVEL sets its threshold.
 * Also exports the request logger, request context and outbound request-id and timeout helpers.
 *
 * Lifted from the mono-repo and trimmed of what operations brings (rung 10): the process hooks that
 * turn every stray console line and crash into a JSON line, and the log contract the container smoke
 * test reads.
 */
import { TutorsLogger, defaultLogger } from "./logger.ts";
import type { LoggerOptions, Logger } from "./types.ts";

export type {
  LogLevel,
  LogEntry,
  LoggerOptions,
  Logger,
  Transport,
  RuntimeOptions,
  RequestLikeEvent,
  RequestLoggerOptions,
  RequestErrorInput,
} from "./types.ts";
export {
  addTransport,
  removeTransport,
  setAppName,
  setGlobalContext,
  getGlobalContext,
  clearGlobalContext,
  resolveLogLevel,
  runtimeContext,
  logServiceStart,
  isLogLevel,
  LOG_LEVELS,
  CORE_LOG_KEYS,
  DEFAULT_LOG_EVENT,
} from "./logger.ts";
export { createRequestLogger, logRequestError, requestIdFrom, levelForStatus, REQUEST_ID_HEADER } from "./request-logger.ts";
export { currentRequestId, runWithRequestContext, type RequestContext } from "./context.ts";
export { serializeError, safeStringify, type SerializedError } from "./errors.ts";
export { withRequestId, withTimeout, OUTBOUND_TIMEOUT_MS } from "./outbound.ts";

export function createLogger(options?: LoggerOptions): Logger {
  return new TutorsLogger(options);
}

const log: Logger = defaultLogger;

export default log;
