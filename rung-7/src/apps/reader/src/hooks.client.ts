import { error } from "@sveltejs/kit";
import { setCourseNotFoundHandler, setCourseUnreachableHandler } from "@tutors/course/course";
import { setLockStore } from "@tutors/rbac";
import { readerLockStore } from "./lib/lock-store.ts";

// Lifted from the mono-repo's hooks.client.ts, which also wires error reporting to the database, the
// Tutors Time source and a timeout for a course host that never answers (all rung 10).

// A course that does not exist is a 404 page, not an unexpected error (a 500). A browser cannot tell
// an unknown course site from being offline, so an unreachable host is a 404 page as well.
setCourseNotFoundHandler((notFound) => error(404, `Course ${notFound.courseId} not found at https://${notFound.courseUrl}/tutors.json`));
setCourseUnreachableHandler(() => error(404, "Course not found"));

// Ladder change: upstream `@tutors/rbac` imports its own lock store, which reaches into two services.
// Here the app hands it the store it composed (src/lib/lock-store.ts), so the platform imports none.
setLockStore(readerLockStore);
