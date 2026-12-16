/** Reads a course folder and turns its markdown, metadata and assets into a Course model. */
import { buildCourse } from "./course-builder.ts";
import { buildTree, copyAssetFiles } from "./resource-builder.ts";
import type { Course } from "@tutors/model";
import type { LearningResource } from "./types.ts";

export function parseCourse(folder: string, silent: boolean = false): [Course, LearningResource] {
  const lr = buildTree(folder);
  return [buildCourse(lr, silent), lr];
}

export function copyAssets(lr: LearningResource, destFolder: string): void {
  copyAssetFiles(lr, destFolder);
}

export type { LearningResource } from "./types.ts";
export { findLastMatchingString } from "./file-utils.ts";
