import { clockStatus } from "./clock.ts";

type Env = Record<string, string | undefined>;

export interface VersionInfo {
  /** Service name, e.g. `tutors-reader`. */
  app: string;
  /** Release version (the rung's root package.json version, fixed at build time). */
  version: string;
  /** Git commit the build was made from, written in when it was built, or `unknown`. */
  revision: string;
  /** When the build was made, as an ISO instant written in when it was built, or `unknown`. */
  built: string;
  /** `frozen` only while the release harness has set `HARNESS_NOW`. */
  clock: "system" | "frozen";
}

export interface VersionOptions {
  app: string;
  version: string;
  revision: string;
  built: string;
  /** Environment to read the clock from. Defaults to `process.env`. */
  env?: Env;
}

function serverEnv(): Env {
  return typeof process !== "undefined" && process.env ? process.env : {};
}

/**
 * Lifted from the mono-repo's `version.ts`. Ladder change: the mono-repo reads the commit and the
 * date from the running server's environment, which its container image sets when it is built. A
 * rung's release is an archive, not an image, so the commit and the date are written into the
 * build by `@tutors/app-config` (docs/the-release.md) and handed in here by GET /version.
 */
export function versionInfo(options: VersionOptions): VersionInfo {
  return {
    app: options.app,
    version: options.version,
    revision: options.revision.trim() || "unknown",
    built: options.built.trim() || "unknown",
    clock: clockStatus(options.env ?? serverEnv()).mode
  };
}

/**
 * `GET /version`: the one route that answers build identity. Everything that
 * differs between two builds of the same source (commit, build date) is
 * confined here, so a release comparison masks exactly one route.
 */
export function versionEndpoint(options: VersionOptions): Response {
  return new Response(JSON.stringify(versionInfo(options)), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
