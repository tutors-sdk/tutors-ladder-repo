import { courseService } from "@tutors/course/course/services/course.svelte";
import type { PageLoad } from "./$types.js";

export const ssr = false;

export const load: PageLoad = async ({ params, fetch, url }) => {
  const source = url.searchParams.get("course");
  const courseId = source ? new URL(source, url).href : params.courseid;
  const course = await courseService.readCourse(courseId, fetch);
  return { course, lo: course };
};
