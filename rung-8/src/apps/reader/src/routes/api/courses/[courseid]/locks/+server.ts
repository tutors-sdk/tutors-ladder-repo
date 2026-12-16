/**
 * PUT /api/courses/:courseid/locks: lock or unlock one learning object, from Educator Control.
 * Body: { loRoute, locked }. Only a signed-in educator of the published course may change a lock;
 * locked_by is their GitHub login from the session, never from the body. Writes tutors_content_locks
 * with the server-only service key. Reading locks stays in the browser with the anon key.
 *
 * 401 signed out; 400 for a course id, body or field the route does not accept; 415 for a body that is
 * not JSON; 403 for anyone who is not an educator of this course; 503 when the course's educators
 * cannot be read, or when there is no database to write to.
 *
 * Ladder change: one educator check. Upstream this route asks `requireEducator` (lib/server/educator.ts),
 * which reads the course from Netlify only and compares logins ignoring case, while the legacy
 * `/api/locks` routes ask `can()` (lib/server/api/authorization.ts), which also reads the hosts in
 * PRIVATE_COURSE_HOSTS, honours PRIVATE_TUTORS_ADMINS and compares logins exactly. The ladder keeps
 * this route's address and answer and asks `can()`, the one authorization module, with the legacy
 * route's order of checks: who, then what, then whether they may.
 */
import { error, json } from "@sveltejs/kit";
import log from "@tutors/logger";
import { readJson, requireDb, requireUser, valid } from "../../../../../lib/server/api/http.ts";
import { authorize } from "../../../../../lib/server/api/access.ts";
import { setLock, StoreError } from "../../../../../lib/server/api/store.ts";
import * as check from "../../../../../lib/server/api/validate.ts";
import type { RequestHandler } from "./$types.js";

export const PUT: RequestHandler = async ({ locals, params, request }) => {
  const user = await requireUser(locals);
  const courseId = valid(check.courseId(params.courseid), "Not a course id");
  const body = await readJson(request);
  const loRoute = valid(check.loRoute(body.loRoute), "loRoute is required");
  if (typeof body.locked !== "boolean") error(400, "locked is true or false");
  if (!(await authorize(user, "content:lock", { kind: "course", courseId }))) error(403, "Only an educator of this course can lock its content");
  try {
    await setLock(requireDb(), user.login, courseId, loRoute, body.locked);
  } catch (cause) {
    if (!(cause instanceof StoreError)) throw cause;
    log.error("Content lock write failed", { courseId, loRoute, error: cause.message });
    error(502, "Could not save the content lock.");
  }
  return json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
};
