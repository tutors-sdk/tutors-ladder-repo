/**
 * The composition root: the whole program, in three functions.
 *
 * `authoring/` and `reading/` never import each other. They are joined here, and only here.
 *
 *     authoring ──┐
 *                 ├──→ format   (model · schema · rules — and format imports only format)
 *     reading   ──┘
 *
 *     tutors.ts ──→ authoring, reading, format
 *
 * Rung 2 adds two commands beside `website`, and they reach different depths:
 *
 *   website    authoring → reading        a folder becomes a site
 *   build      authoring → a file         a folder becomes tutors.json
 *   validate   format/rules alone         a folder is read, and nothing is produced
 *
 * `validate` touching neither `authoring/` nor `reading/` is the interesting one. The rules
 * read the folder themselves, because they have to describe folders the generator discards.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { copyAssets, parseCourse } from "./authoring/index.ts";
import { generateStaticSite } from "./reading/index.ts";
import { loadMath } from "./format/model/index.ts";
import { buildCourseTree, checkCourse, exitCodeFor, jsonReport, textReport } from "./format/rules/index.ts";
import type { Finding, ReportFormat } from "./format/rules/index.ts";

/** The calls the build commands make, so a test can stand in for any one of them. */
export interface Generator {
  parseCourse: typeof parseCourse;
  generateStaticSite: typeof generateStaticSite;
  copyAssets: typeof copyAssets;
}

const defaultGenerator: Generator = { parseCourse, generateStaticSite, copyAssets };

const NOT_A_COURSE = "Cannot locate course.md. Please change to a course folder and try again.\n";

function isCourseFolder(srcFolder: string): boolean {
  return fs.existsSync(path.join(srcFolder, "course.md"));
}

/**
 * Builds the course in `srcFolder` into `srcFolder/html` and returns the process exit code:
 * 0 for a completed build, 1 when `course.md` is missing or generation fails.
 *
 * On failure assets are not copied, so a partial `html/` folder is never presented as a
 * finished build.
 */
export async function buildWebsite(srcFolder: string, generator: Generator = defaultGenerator): Promise<number> {
  if (!isCourseFolder(srcFolder)) {
    process.stderr.write(NOT_A_COURSE);
    return 1;
  }

  // The reader loads KaTeX on demand so its bundle can skip it. The generator renders every
  // course up front, so it always has maths on. The composition root makes that choice.
  await loadMath();

  const destFolder = path.join(srcFolder, "html");
  const [course, lr] = generator.parseCourse(srcFolder);

  if (!(await generator.generateStaticSite(course, destFolder))) {
    process.stderr.write("tutors: static generation failed; html/ is incomplete and assets were not copied.\n");
    return 1;
  }

  generator.copyAssets(lr, destFolder);
  return 0;
}

/**
 * Builds the course in `srcFolder` into `srcFolder/json/tutors.json`, with its assets beside
 * it, and returns the process exit code.
 *
 * **The course is written before it is decorated.** `decorateCourseTree` adds courseId,
 * courseUrl, the indexes and the walls — everything a reader needs, and nothing two readers
 * would agree on. Writing those into the file would be writing one reader's opinions into the
 * contract, so `buildWebsite` decorates (inside `generateStaticSite`) and `buildJson` does
 * not. One line of difference, and the reason the schema in `format/schema/` can exist at all.
 */
export async function buildJson(srcFolder: string, generator: Generator = defaultGenerator): Promise<number> {
  if (!isCourseFolder(srcFolder)) {
    process.stderr.write(NOT_A_COURSE);
    return 1;
  }

  await loadMath();

  const destFolder = path.join(srcFolder, "json");
  const [course, lr] = generator.parseCourse(srcFolder);

  fs.mkdirSync(destFolder, { recursive: true });
  fs.writeFileSync(path.join(destFolder, "tutors.json"), JSON.stringify(course));

  generator.copyAssets(lr, destFolder);
  return 0;
}

export interface ValidateOptions {
  format?: ReportFormat;
  /** Treat warnings as errors too. What a course's own CI turns on once it is clean. */
  strict?: boolean;
  write?: (text: string) => void;
}

/**
 * Checks the course folder against the rules in `format/rules/` and returns the process exit
 * code: 1 if anything is an error, 0 otherwise.
 *
 * Note what is *not* here: no parse, no render, no output folder. Validation is the one
 * command that produces nothing, which is why it can run on a course too broken to build.
 */
export function validateCourse(srcFolder: string, options: ValidateOptions = {}): number {
  const { format = "text", strict = false, write = (text: string) => process.stdout.write(text) } = options;

  if (!fs.existsSync(srcFolder)) {
    process.stderr.write(`tutors: no such folder: ${srcFolder}\n`);
    return 1;
  }

  const tree = buildCourseTree(srcFolder);
  const read = (relative: string) => fs.readFileSync(path.join(srcFolder, relative), "utf8");
  const findings: Finding[] = checkCourse(tree, read);

  write(format === "json" ? jsonReport(findings) : textReport(findings));

  if (strict) return findings.length > 0 ? 1 : 0;
  return exitCodeFor(findings);
}
