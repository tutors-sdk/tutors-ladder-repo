/**
 * A course's address becomes its id, and the id is one segment of every reader URL.
 *
 * `determineCourseUrl` is the mono-repo's, with one ladder change: a course served below a path
 * keeps its slashes as `%2F`, so `/course/[courseid]` still matches it and every route the
 * course writes carries the whole address. Without that, `?course=` could name only a course at
 * the root of a host, and the reader's own fixture copy (`/demo-course/`) could not be opened.
 */
import { describe, expect, test } from "vitest";
import { determineCourseUrl } from "../../src/services/course/src/course/services/lo-tree.ts";

describe("determineCourseUrl", () => {
  test.each([
    { input: "reference-course", courseId: "reference-course", courseUrl: "reference-course.netlify.app", protocol: "https://" },
    { input: "https://reference-course.netlify.app", courseId: "reference-course", courseUrl: "reference-course.netlify.app", protocol: "https://" },
    { input: "courses.example", courseId: "courses.example", courseUrl: "courses.example", protocol: "https://" },
    { input: "localhost:5173", courseId: "localhost:5173", courseUrl: "localhost:5173", protocol: "http://" },
    { input: "http://127.0.0.1:4173/", courseId: "127.0.0.1:4173", courseUrl: "127.0.0.1:4173", protocol: "http://" }
  ])("$input is course $courseId at $protocol$courseUrl", ({ input, ...expected }) => {
    expect(determineCourseUrl(input)).toEqual(expected);
  });

  test("a course below a path keeps the path in its id, as one URL segment", () => {
    expect(determineCourseUrl("https://courses.example/modules/demo-course/")).toEqual({
      courseId: "courses.example%2Fmodules%2Fdemo-course",
      courseUrl: "courses.example/modules/demo-course",
      protocol: "https://"
    });
  });

  test("the encoded id, decoded as SvelteKit decodes a parameter, is the same course", () => {
    const { courseId } = determineCourseUrl("localhost:4173/demo-course");
    expect(determineCourseUrl(decodeURIComponent(courseId))).toEqual(determineCourseUrl("localhost:4173/demo-course"));
  });

  test("refuses an address that is not http or https", () => {
    expect(() => determineCourseUrl("javascript://alert(1)")).toThrow(/Unsupported course URL scheme/);
  });
});
