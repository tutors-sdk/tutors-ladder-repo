/**
 * Authoring: a folder of markdown → a `Course`.
 *
 * This is the half of the program that knows about your file system — that `topic-01-basics/`
 * is a topic because of the first segment of its name, that `course.md` holds the course title,
 * that a `.pdf` beside a `talk-` folder is that talk's slides.
 *
 * It depends on `course/model/` and on nothing else. It has never heard of HTML.
 */
import { buildCourse } from "./authoring/course-builder.ts";
import { buildTree, copyAssetFiles } from "./authoring/resource-builder.ts";
import type { Course } from "../model/index.ts";
import type { LearningResource } from "./authoring/types.ts";

/**
 * Reads the course folder and returns the `Course` it describes, together with the raw
 * `LearningResource` tree the assets are later copied from.
 */
export function parseCourse(folder: string, silent: boolean = false): [Course, LearningResource] {
  const lr = buildTree(folder);
  const course = buildCourse(lr, silent);
  return [course, lr];
}

/** Copies every asset the course references — images, PDFs, archives — into the built site. */
export function copyAssets(lr: LearningResource, destFolder: string): void {
  copyAssetFiles(lr, destFolder);
}

export type { LearningResource } from "./authoring/types.ts";
