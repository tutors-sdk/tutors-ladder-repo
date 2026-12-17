/**
 * A fixture course, built to tutors.json and read back — the reader's actual input.
 *
 * A component test could hand-write a Course object, and it would be faster and more
 * readable and would prove nothing. The whole claim of rungs 2 to 4 is that the authoring
 * side and the reading side meet at one file, so a reader test that never sees that file is
 * testing a different program. This runs `tutors build` and reads what it wrote.
 *
 * The Rule that compares the reader's pages with the static generator's (rung 5) builds the
 * static site itself, in its steps: it needs the folder, not the document.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { buildJson } from "@tutors/cli";
import type { TutorsJsonCourse } from "@tutors/types";
import { tempCopyOf } from "./courses.ts";

/**
 * Builds a fixture, or a course folder a test made with `courseOf`, and returns the parsed
 * tutors.json, exactly as the browser would receive it.
 */
export async function tutorsJsonOf(fixture: string): Promise<TutorsJsonCourse> {
  const dir = path.isAbsolute(fixture) ? fixture : tempCopyOf(fixture);
  const code = await buildJson(dir);
  if (code !== 0) throw new Error(`${fixture} did not build (exit ${code})`);
  return JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8")) as TutorsJsonCourse;
}
