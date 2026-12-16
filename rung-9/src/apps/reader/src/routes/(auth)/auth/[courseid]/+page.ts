import type { PageLoad } from "./$types.js";

/** Sign in, then return to this course: /auth/<course id>. */
export const load: PageLoad = async ({ params }) => {
  const courseId = params.courseid;
  return {
    courseId
  };
};
