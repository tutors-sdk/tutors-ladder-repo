import { courseService } from "@tutors/course/course";
import type { PageLoad } from "./$types.js";

/** One course's live page: the course itself, read as the reader reads it, for its title. */
export const load: PageLoad = async ({ params, fetch }) => {
  const course = await courseService.readCourse(params.courseid, fetch);
  return {
    courseid: params.courseid,
    course: course
  };
};
