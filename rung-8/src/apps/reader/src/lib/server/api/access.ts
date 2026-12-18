/**
 * The reader's one authorization module, configured from the private environment, and `authorize`,
 * the form of `can()` a route calls. Lifted from the mono-repo, less the origins allowed to read
 * /api/time with the reader's cookie, which serve the time dashboard (rung 10).
 */
import { error } from "@sveltejs/kit";
import * as env from "$app/env/private";
import type { Permission } from "@tutors/rbac/types";
import { AuthorizationUnavailableError, createAuthorization, listFromEnv, type Actor, type Authorization, type Resource } from "./authorization.ts";

let instance: Authorization | undefined;

/** The reader's one authorization module, configured from the private environment. */
export function authorization(): Authorization {
  instance ??= createAuthorization({
    fetch,
    allowedHosts: listFromEnv(env.PRIVATE_COURSE_HOSTS),
    admins: listFromEnv(env.PRIVATE_TUTORS_ADMINS)
  });
  return instance;
}

/** can(), for a route: 503 when the course's educators cannot be read (Rule 0034) rather than a silent no. */
export async function authorize(actor: Actor | null, action: Permission, resource: Resource): Promise<boolean> {
  try {
    return await authorization().can(actor, action, resource);
  } catch (e) {
    if (e instanceof AuthorizationUnavailableError) error(503, "Could not read who teaches this course from its host; try again shortly");
    throw e;
  }
}

/**
 * Whether the reader's server can read the course at all: its host serves a tutors.json for it. The
 * same lookup `can()` makes, and the same 503 when the host cannot be reached. Ladder addition, for
 * the shared whiteboard (routes/api/whiteboard).
 */
export async function knownCourse(courseId: string): Promise<boolean> {
  try {
    return (await authorization().course(courseId)) !== null;
  } catch (e) {
    if (e instanceof AuthorizationUnavailableError) error(503, "Could not read this course from its host; try again shortly");
    throw e;
  }
}
