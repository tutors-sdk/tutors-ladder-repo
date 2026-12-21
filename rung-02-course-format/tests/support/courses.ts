/**
 * Course folders for tests to build on and break.
 *
 * `tempCopyOf` gives a named temporary copy of a fixture. The name matters: the course's `id`
 * in tutors.json is the folder's own name, so a copy in a randomly named directory produces a
 * different document every run, and the golden-file test in `tests/contract/` could not exist.
 * One of those small facts that is obvious once a test has failed on it.
 *
 * `courseOf` builds a folder from a description, so a rule test can say what it is testing in
 * four lines instead of shipping another fixture.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const fixtures = path.join(here, "..", "fixtures");

/** A copy of a fixture course, in a temporary folder of the same name. Never writes into the fixture. */
export function tempCopyOf(course: string): string {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "rung-2-"));
  const dir = path.join(parent, course);
  fs.cpSync(path.join(fixtures, course), dir, { recursive: true });
  return dir;
}

/** A course folder built from a map of relative path to contents. Empty string makes an empty file. */
export function courseOf(files: Record<string, string>, name = "a-course"): string {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "rung-2-"));
  const dir = path.join(parent, name);
  for (const [relative, contents] of Object.entries(files)) {
    const full = path.join(dir, relative);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, contents);
  }
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Every file under `dir` matching `match`, as paths relative to `dir`. */
export function filesUnder(dir: string, match: (name: string) => boolean): string[] {
  const found: string[] = [];
  const walk = (d: string) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (match(entry.name)) found.push(path.relative(dir, full));
    }
  };
  walk(dir);
  return found;
}
