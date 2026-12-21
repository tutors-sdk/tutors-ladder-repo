/**
 * A fixture course, built to tutors.json and read back — the reader's actual input.
 *
 * A component test could hand-write a Course object, and it would be faster and more
 * readable and would prove nothing. The whole claim of rungs 2 to 4 is that the authoring
 * side and the reading side meet at one file, so a reader test that never sees that file is
 * testing a different program. This runs `tutors build` and reads what it wrote.
 *
 * (The previous version of this rung also had `generatedRoutesOf`, for the Rule that
 * compared the reader's reachable pages with the static generator's. Rung 5 reintroduces
 * that comparison when the reader has routes to reach things by; until then it would be
 * a helper with nothing to help.)
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { buildJson } from "@tutors/cli";
import type { TutorsJsonCourse } from "@tutors/types";
import { tempCopyOf } from "./courses.ts";

/** Builds a fixture and returns the parsed tutors.json, exactly as the browser would receive it. */
export async function tutorsJsonOf(fixture: string): Promise<TutorsJsonCourse> {
  const dir = tempCopyOf(fixture);
  const code = await buildJson(dir);
  if (code !== 0) throw new Error(`${fixture} did not build (exit ${code})`);
  return JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8")) as TutorsJsonCourse;
}
