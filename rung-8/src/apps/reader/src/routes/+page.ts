import { redirect } from "@sveltejs/kit";
import { courseService } from "@tutors/course/course";
import type { PageLoad } from "./$types.js";

/**
 * The reader's front door. Upstream `/` lists the courses a signed-in student has visited. The
 * server keeps that list from rung 7 (`/api/profile`), but the ladder keeps the simpler door: it opens
 * one course and hands over to that course's own URL.
 *
 * `?course=` names the course by the URL of its tutors.json, as on rung 4. The default is the course
 * served beside the reader, which is what `pnpm dev` builds. From here on the course travels in the
 * path, not the query: every route is `/<kind>/<course id>/…`, the id is the course's address, and
 * every link in the course is written with it, so following a card cannot lose the course.
 *
 * The course is loaded before the redirect, rather than by the page redirected to, so that an
 * explicit `http://` in the query is used: an id alone means https, except for a local host.
 */
export const load: PageLoad = async ({ url, fetch }) => {
  const document = new URL(url.searchParams.get("course") ?? "/tutors.json", url);
  const address = document.href.replace(/\/tutors\.json$/i, "");
  const course = await courseService.getOrLoadCourse(address, fetch);
  redirect(307, course.route);
};
