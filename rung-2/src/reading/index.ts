/**
 * Reading: a `Course` → a website.
 *
 * This is the half of the program that knows about HTML — Vento templates, Marp slides, icons
 * and colours. It depends on `format/` and on nothing else. It has never heard of your folder
 * layout, and it cannot read a `.md` file.
 *
 * Rung 1 has one reader. The format still earns its own folder, because two things already
 * depend on it from opposite sides.
 */
import { decorateCourseTree, type Course } from "../format/model/index.ts";
import { emitStaticCourse } from "./static/course-emitter.ts";
import { initTemplateEngine } from "./static/template-engine.ts";
import { writeVentoTemplates } from "./static/template-writer.ts";

/**
 * Writes the whole site for `course` into `destFolder`, and reports whether it completed.
 *
 * On failure the caller must not copy assets: a half-written `html/` folder should never be
 * presented as a finished build.
 */
export async function generateStaticSite(course: Course, destFolder: string): Promise<boolean> {
  try {
    writeVentoTemplates(destFolder);
    decorateCourseTree(course);
    initTemplateEngine(destFolder);
    await emitStaticCourse(destFolder, course);
    return true;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error generating static course: ${message}\n`);
    return false;
  }
}
