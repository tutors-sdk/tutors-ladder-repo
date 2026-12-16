import { currentCourse } from "@tutors/runes";
import { courseService } from "@tutors/course/course";
import type { PageLoad } from "./$types.js";

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
  const course = await courseService.readCourse(params.courseid, fetch);
  currentCourse.value = course;

  return {
    course,
    lo: course
  };
};
