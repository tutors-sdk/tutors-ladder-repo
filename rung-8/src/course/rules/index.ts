/**
 * The rules: what makes a course folder a *good* course folder.
 *
 * `model/` says what a course is. `types/` says what the file we publish looks like. This
 * says what we will tell an author about theirs. All three are the format — they are opinions
 * about courses, not about rendering — which is why they live together under `course/` and
 * why neither `authoring/` nor `site/` is allowed to import any of them in reverse.
 *
 * Notably, `rules/` does not import `authoring/` either, and `.dependency-cruiser.cjs`
 * enforces that. See the comment at the top of `tree.ts` for why: the validator must be able
 * to talk about folders the generator has already thrown away.
 */
export { ruleCatalogue, severityOf } from "./finding.ts";
export type { Finding, RuleId, RuleInfo, Severity } from "./finding.ts";
export { buildCourseTree, extensionOf, isImage, isSkippedFolder, kindOf, slugify, typedNodes } from "./tree.ts";
export type { CourseFile, CourseNode, CourseTree } from "./tree.ts";
export { bodyOf, checkCourse, descriptorOf, titleOf, v001, v002, v003, v004, v005, v007, v008, v012, v013v014 } from "./checks.ts";
export { exitCodeFor, jsonReport, textReport } from "./report.ts";
export type { ReportFormat } from "./report.ts";
