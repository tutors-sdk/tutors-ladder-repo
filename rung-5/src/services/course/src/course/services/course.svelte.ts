/** Browser-side subset of the mono repo's CourseService. */
import { decorateCourseTree, type Course } from "@tutors/model";
import type { TutorsJsonCourse } from "@tutors/types";
import { setCourseAssetBase } from "../../course.ts";
import { determineCourseUrl } from "./lo-tree.ts";
import type { CourseService } from "../types.ts";

export const courseService: CourseService = {
  courses: new Map<string, Course>(),

  async getOrLoadCourse(courseId: string, fetchFunction: typeof fetch): Promise<Course> {
    const address = determineCourseUrl(courseId);
    const documentUrl = `${address.protocol}//${address.courseUrl}/tutors.json`;
    setCourseAssetBase(documentUrl);
    const cached = this.courses.get(address.courseId);
    if (cached) return cached;

    const response = await fetchFunction(documentUrl);
    // Rule 0015: the rejection names the HTTP answer, so a missing course reads as one.
    if (response.status === 404) throw new Error(`Course not found (404 Not Found): ${documentUrl}`);
    if (!response.ok) throw new Error(`Fetch failed with status ${response.status}: ${documentUrl}`);

    const document = await response.json() as TutorsJsonCourse;
    const resolvedUrl = response.url || documentUrl;
    setCourseAssetBase(resolvedUrl);
    const course = document as unknown as Course;
    decorateCourseTree(course, address.courseId, address.courseUrl);
    this.courses.set(address.courseId, course);
    return course;
  },

  async readCourse(courseId: string, fetchFunction: typeof fetch): Promise<Course> {
    return this.getOrLoadCourse(courseId, fetchFunction);
  }
};
