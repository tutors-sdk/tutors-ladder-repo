/**
 * The data API: every route the reader's browser code may call for data it does not read in public,
 * with what each one takes and returns. Browser packages talk to data only through this contract (the
 * client in client.ts); the server side implements it, in the reader (apps/reader/src/routes/api).
 * The database behind it can change without any browser package noticing: this layer is the seam.
 *
 * Every route identifies the caller from the session; nothing here carries a student id.
 *
 * Lifted from the mono-repo and trimmed to the routes rung 7 serves: who I am, my courses, a course
 * visit and a lock. Analytics (rung 10), presence and the whiteboard (rung 8), the time rows (rung 10)
 * and the legacy lock removal, which no browser code calls, are not here.
 */

/** GET /api/me: the signed-in user's stored sentiment and online status. */
export interface MyStatus {
  sentiment: string | null;
  online_status: string | null;
}

/** PUT /api/me (on sign-in): what the user may set about themselves. */
export interface MyStatusChange {
  sentiment?: string;
  onlineStatus?: "online" | "offline";
}

/** GET and PUT /api/profile: the signed-in user's course-visit history. */
export interface Profile<Visit = Record<string, unknown>> {
  courseVisits: Visit[];
}

/** POST /api/courses/visit: a visit to a published course, for the public catalogue. */
export interface CourseVisitReport {
  courseId: string;
  courseRecord: Record<string, unknown>;
}

/** PUT /api/courses/:courseId/locks (educators only). */
export interface LockChange {
  courseId: string;
  loRoute: string;
  locked: boolean;
}
