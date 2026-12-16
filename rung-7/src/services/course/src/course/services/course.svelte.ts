/**
 * Core service for managing course content and navigation.
 * Handles course loading, caching, and content transformation.
 *
 * Lifted from the mono-repo and trimmed of what later rungs bring: notebooks (rung 8), and the fetch
 * timeout with its logging, which serve the resilience checks of rung 10. Upstream also imports the
 * educator flag and never reads it.
 */

import { loadMath, mayContainMath, type Lo, type Course, type Lab, type Note } from "@tutors/model";
import { LiveLab } from "./live-lab.ts";
import { markdownService } from "../../markdown/index.ts";
import { loadCodeHighlighter, mayContainCode } from "../../markdown/services/code-highlighter.ts";
import { courseProtocol, currentCourse, currentLo, rune } from "@tutors/runes";
import type { CourseService, LabService } from "../types.ts";
import { courseProtocolOf, decorateCourseTree, determineCourseUrl } from "./lo-tree.ts";

/** A course whose tutors.json is not there: the host answered 404. */
export class CourseNotFoundError extends Error {
  // Fields declared and assigned, not constructor parameter properties: the ladder runs TypeScript
  // through Node's type stripping, which only erases syntax and cannot generate the assignments.
  readonly courseId: string;
  readonly courseUrl: string;
  constructor(courseId: string, courseUrl: string) {
    super("Fetch failed with status 404");
    this.name = "CourseNotFoundError";
    this.courseId = courseId;
    this.courseUrl = courseUrl;
  }
}

let courseNotFound: (error: CourseNotFoundError) => never = (error) => {
  throw error;
};

let courseUnreachable: (cause: TypeError) => never = (cause) => {
  throw cause;
};

/**
 * An app sets this to `(e) => error(404, ...)` so a missing course renders as "Page Not Found".
 * The app has to supply it: SvelteKit recognises an expected error with `instanceof`, and this
 * package does not resolve the same copy of SvelteKit as the app does.
 * Left unset, a missing course is an unexpected error, which SvelteKit renders as a 500.
 */
export function setCourseNotFoundHandler(handler: (error: CourseNotFoundError) => never): void {
  courseNotFound = handler;
}

/**
 * A browser reports a host that does not exist, and a 404 sent without CORS headers (Netlify's,
 * for an unknown site), as a TypeError with no status: the same TypeError as being offline. The
 * service lets it propagate; an app that would rather show "Page Not Found" for it than an
 * unexpected error sets this, as it does setCourseNotFoundHandler.
 */
export function setCourseUnreachableHandler(handler: (cause: TypeError) => never): void {
  courseUnreachable = handler;
}

export const courseService: CourseService = {
  /** Cache of loaded courses indexed by courseId */
  courses: new Map<string, Course>(),
  /** Cache of live lab instances indexed by labId */
  labs: new Map<string, LiveLab>(),
  /** Cache of processed notes indexed by noteId */
  notes: new Map<string, Note>(),
  /** Current course URL */
  courseUrl: rune(""),

  /**
   * Fetches and caches a course by ID. Handles both direct URLs and Netlify domains.
   * @param courseId - Course identifier
   * @param fetchFunction - Fetch implementation for HTTP requests
   * @returns Promise resolving to the loaded Course
   */
  async getOrLoadCourse(courseId: string, fetchFunction: typeof fetch): Promise<Course> {
    // Normalize before the cache lookup, so every form of one course's address shares one entry.
    const { courseId: normalizedCourseId, courseUrl, protocol } = determineCourseUrl(courseId);
    courseId = normalizedCourseId;
    let course = this.courses.get(courseId);

    if (!course) {
      const url = `${protocol}${courseUrl}/tutors.json`;
      const response = await fetchFunction(url).catch((cause: unknown) => {
        if (cause instanceof TypeError) courseUnreachable(cause);
        throw cause;
      });
      if (response.status === 404) {
        return courseNotFound(new CourseNotFoundError(courseId, courseUrl));
      }

      if (!response.ok) {
        throw new Error(`Fetch failed with status ${response.status}`);
      }
      const text = await response.text();
      // KaTeX is loaded on demand; every later conversion of this course is synchronous, so load it before any.
      if (mayContainMath(text)) await loadMath();
      // Shiki likewise, for a course with a fenced code block (Rule 0795).
      if (mayContainCode(text)) await loadCodeHighlighter();
      course = JSON.parse(text) as Course;
      decorateCourseTree(course, courseId, courseUrl, protocol);
      this.courses.set(courseId, course);
    }

    return course;
  },

  /**
   * Loads a course and updates global state
   * @param courseId - Course identifier
   * @param fetchFunction - Fetch implementation
   * @returns Promise resolving to the loaded Course
   */
  async readCourse(courseId: string, fetchFunction: typeof fetch): Promise<Course> {
    const course = await this.getOrLoadCourse(courseId, fetchFunction);
    this.courseUrl.value = course.courseUrl;
    // Set on every selection, cache hits included, so a course viewed earlier cannot leave its protocol behind.
    courseProtocol.value = courseProtocolOf(course);
    currentCourse.value = course;
    currentLo.value = course;
    return course;
  },

  /**
   * Loads a topic from a course and updates current learning object
   * @param courseId - Course identifier
   * @param topicId - Topic identifier
   * @param fetchFunction - Fetch implementation
   * @returns Promise resolving to the topic
   */
  async readTopic(courseId: string, topicId: string, fetchFunction: typeof fetch): Promise<Lo> {
    const course = await this.readCourse(courseId, fetchFunction);
    const topic = course.topicIndex.get(topicId);
    if (topic) {
      currentLo.value = topic;
    }
    return topic ?? course;
  },

  /**
   * Creates or retrieves a LiveLab instance for a lab
   * @param courseId - Course identifier
   * @param labId - Lab identifier
   * @param fetchFunction - Fetch implementation
   * @returns Promise resolving to LiveLab instance
   */
  async readLab(courseId: string, labId: string, fetchFunction: typeof fetch): Promise<LabService> {
    const course = await this.readCourse(courseId, fetchFunction);

    const lastSegment = labId.substring(labId.lastIndexOf("/") + 1);
    if (!lastSegment.startsWith("book")) {
      labId = labId.slice(0, labId.lastIndexOf("/"));
    }

    let liveLab = this.labs.get(labId);
    if (!liveLab) {
      const lab = course.loIndex.get(labId) as Lab;
      markdownService.convertLabToHtml(course, lab);
      liveLab = new LiveLab(course, lab, labId);
      this.labs.set(labId, liveLab);
    }

    currentLo.value = liveLab.lab;
    return liveLab;
  },

  /**
   * Retrieves all learning objects of a specific type from a course
   * @param courseId - Course identifier
   * @param type - Type of learning objects to retrieve
   * @param fetchFunction - Fetch implementation
   * @returns Promise resolving to array of learning objects
   */
  async readWall(courseId: string, type: string, fetchFunction: typeof fetch): Promise<Lo[]> {
    const course = await this.readCourse(courseId, fetchFunction);
    const wall = course.wallMap?.get(type);
    return wall ?? [];
  },

  /**
   * Loads a specific learning object and processes it if needed
   * @param courseId - Course identifier
   * @param loId - Learning object identifier
   * @param fetchFunction - Fetch implementation
   * @returns Promise resolving to the learning object
   */
  async readLo(courseId: string, loId: string, fetchFunction: typeof fetch): Promise<Lo> {
    const course = await this.readCourse(courseId, fetchFunction);
    const lo = course.loIndex.get(loId);
    if (lo) {
      currentLo.value = lo;
    }
    if (lo?.type === "note") {
      if (!this.notes.has(loId)) {
        markdownService.convertNoteToHtml(course, lo as Note);
        this.notes.set(loId, lo as Note);
      }
    }
    return lo ?? course;
  },

  /**
   * Refreshes all cached labs and notes, forcing markdown to HTML reconversion
   */
  refreshAllLabs() {
    for (const liveLab of this.labs.values()) {
      markdownService.convertLabToHtml(liveLab.course, liveLab.lab, true);
      liveLab.convertMdToHtml();
      liveLab.refreshStep();
    }
    for (const note of this.notes.values()) {
      markdownService.convertNoteToHtml(currentCourse.value!, note, true);
    }
  }
};
