/**
 * The format: what a Tutors course *is*.
 *
 * This folder imports nothing outside itself — no file system, no templates, no CLI. It is the
 * vocabulary that both halves of the program agree on: `authoring/` produces these types from a
 * folder of markdown, `reading/` renders them to a website. Neither knows about the other.
 *
 * That one-way shape is enforced, not just intended: see `.dependency-cruiser.cjs`.
 */
export * from "./types/index.ts";
export * from "./utils/course-utils.ts";
export * from "./utils/lo-utils.ts";
export * from "./utils/markdown-utils.ts";
export * from "./services/lo-tree.ts";
