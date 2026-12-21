import { error } from "@sveltejs/kit";
import { setCourseNotFoundHandler, setCourseUnreachableHandler } from "@tutors/course/course";

// Lifted from the mono-repo's hooks.client.ts, which also wires error reporting and the clock (rung 7
// and later) and a timeout for a host that never answers, which comes with `@tutors/logger`.

// A course that does not exist is a 404 page, not an unexpected error (a 500). A browser cannot tell
// an unknown course site from being offline, so an unreachable host is a 404 page as well.
setCourseNotFoundHandler((notFound) => error(404, `Course ${notFound.courseId} not found at https://${notFound.courseUrl}/tutors.json`));
setCourseUnreachableHandler(() => error(404, "Course not found"));
