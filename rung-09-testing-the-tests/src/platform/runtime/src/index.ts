/**
 * Public entry point of @tutors/runtime: the server clock seam (frozen when HARNESS_NOW is set), and the
 * build identity `GET /version` answers.
 *
 * Lifted from the mono-repo. The version info arrives with the release kit at rung 7, with one ladder
 * change, in version.ts.
 */
export { now, nowMs, clockStatus, announceClock, CLOCK_ENV, type ClockStatus } from "./clock.ts";
export { versionEndpoint, versionInfo, type VersionInfo, type VersionOptions } from "./version.ts";
