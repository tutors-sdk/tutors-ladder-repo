/**
 * Public entry point of @tutors/runtime: the server clock seam (frozen when HARNESS_NOW is set).
 *
 * Lifted from the mono-repo and trimmed of the build version info behind `GET /version`, which
 * belongs to release engineering (rung 10).
 */
export { now, nowMs, clockStatus, announceClock, CLOCK_ENV, type ClockStatus } from "./clock.ts";
