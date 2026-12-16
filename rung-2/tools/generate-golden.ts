/**
 * Writes tests/contract/golden/minimal-course.json from the fixture course.
 *
 *     pnpm generate:golden
 *
 * Run this only when you *meant* to change the generator's output, and read the diff before
 * committing it. The golden file is not a cache: it is the record of what this program emits,
 * reviewed by a person, one commit at a time.
 *
 * The fixture is copied into a folder of its own name first, because the course's id is its
 * folder's name — see `tests/support/courses.ts`.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import * as os from "node:os";
import { buildJson } from "../src/apps/cli/tutors.ts";

const here = path.dirname(fileURLToPath(import.meta.url));

export const GOLDEN_FILE = path.join(here, "..", "tests", "contract", "golden", "minimal-course.json");

if (process.argv[1]?.endsWith("generate-golden.ts")) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "golden-"));
  const dir = path.join(parent, "minimal-course");
  fs.cpSync(path.join(here, "..", "tests", "fixtures", "minimal-course"), dir, { recursive: true });

  const code = await buildJson(dir);
  if (code !== 0) {
    process.stderr.write("the fixture course did not build; the golden file was not written\n");
    process.exitCode = 1;
  } else {
    const document = JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8"));
    fs.mkdirSync(path.dirname(GOLDEN_FILE), { recursive: true });
    fs.writeFileSync(GOLDEN_FILE, `${JSON.stringify(document, null, 2)}\n`);
    process.stdout.write(`wrote ${GOLDEN_FILE}\n`);
  }
}
