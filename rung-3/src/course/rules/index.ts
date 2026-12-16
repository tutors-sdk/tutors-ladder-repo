/**
 * The rules: what makes a course folder a *good* course folder.
 *
 * `model/` says what a course is. `types/` says what the published file looks like. This
 * says what we will tell an author about theirs. These are course concerns rather than app
 * concerns, so they live under `course/`; the dependency rules keep their directions clear.
 *
 * Notably, `rules/` does not import `generator/` either, and `.dependency-cruiser.cjs`
 * enforces that. See the comment at the top of `tree.ts` for why: the validator must be able
 * to talk about folders the generator has already thrown away.
 */
export { ruleCatalogue, severityOf } from "./finding.ts";
export type { Finding, RuleId, RuleInfo, Severity } from "./finding.ts";
export { buildCourseTree, extensionOf, isImage, isSkippedFolder, kindOf, slugify, typedNodes } from "./tree.ts";
export type { CourseFile, CourseNode, CourseTree } from "./tree.ts";
export { bodyOf, checkCourse, descriptorOf, titleOf, v001, v002, v003, v004, v005, v007, v008, v012 } from "./checks.ts";
export { exitCodeFor, jsonReport, textReport } from "./report.ts";
export type { ReportFormat } from "./report.ts";
