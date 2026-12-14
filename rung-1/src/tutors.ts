/**
 * The composition root: the whole program, in one function.
 *
 * `authoring/` and `reading/` never import each other. They are joined here, and only here —
 * which is why you can read either half without the other in your head, and why a second
 * reader could be added later without touching the authoring side at all.
 *
 *     authoring ──┐
 *                 ├──→ format
 *     reading   ──┘
 *
 *     tutors.ts ──→ authoring, reading
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { copyAssets, parseCourse } from "./authoring/index.ts";
import { generateStaticSite } from "./reading/index.ts";
import { loadMath } from "./format/model/index.ts";

/** The calls `buildWebsite` makes, so a test can stand in for any one of them. */
export interface Generator {
  parseCourse: typeof parseCourse;
  generateStaticSite: typeof generateStaticSite;
  copyAssets: typeof copyAssets;
}

const defaultGenerator: Generator = { parseCourse, generateStaticSite, copyAssets };

/**
 * Builds the course in `srcFolder` into `srcFolder/html` and returns the process exit code:
 * 0 for a completed build, 1 when `course.md` is missing or generation fails.
 *
 * On failure assets are not copied, so a partial `html/` folder is never presented as a
 * finished build. That rule is the subject of this rung's first requirement.
 */
export async function buildWebsite(srcFolder: string, generator: Generator = defaultGenerator): Promise<number> {
  if (!fs.existsSync(path.join(srcFolder, "course.md"))) {
    process.stderr.write("Cannot locate course.md. Please change to a course folder and try again.\n");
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
