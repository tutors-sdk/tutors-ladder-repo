/** Course folder parsing, tutors.json generation and static site generation. */
export { copyAssets, findLastMatchingString, parseCourse } from "./authoring/index.ts";
export type { LearningResource } from "./authoring/index.ts";
export { generateStaticSite } from "./site/index.ts";
