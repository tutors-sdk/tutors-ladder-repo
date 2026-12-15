import type { Course } from "@tutors/model";

/** Course loading surface used by the reader routes on rung 4. */
export interface CourseService {
  courses: Map<string, Course>;
  getOrLoadCourse(courseId: string, fetchFunction: typeof fetch): Promise<Course>;
  readCourse(courseId: string, fetchFunction: typeof fetch): Promise<Course>;
}
