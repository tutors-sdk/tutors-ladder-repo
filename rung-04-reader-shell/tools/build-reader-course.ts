/**
 * Builds a fixture course into the reader's static/ folder.
 *
 *     pnpm generate:reader-course [minimal-course|demo-course|learn]
 *
 * The reader needs a course to read, and on this rung there is no server to fetch one from.
 * So `tutors build` writes tutors.json and its assets into `src/apps/reader/static/`, and
 * Vite serves them as if they were published.
 *
 * `learn` is the rung's own small course, from learn/ rather than tests/fixtures/. `pnpm learn` asks
 * for it, so the course about this rung opens in this rung's reader.
 *
 * This file is the seam between the two halves at their most literal: the authoring side
 * writes a file, the reading side reads it, and nothing else passes between them. A real
 * deployment replaces this script with a URL and changes nothing else.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson } from "@tutors/cli";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

export const READER_STATIC = path.join(root, "src", "apps", "reader", "static");

const LEARN = path.join(root, "learn");
/** What `pnpm learn:build` writes into learn/. Output, not course. */
const BUILT = new Set([path.join(LEARN, "json"), path.join(LEARN, "html")]);

export async function buildReaderCourse(fixture: string): Promise<number> {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "reader-course-"));
  const dir = path.join(parent, fixture);
  const source = fixture === "learn" ? LEARN : path.join(root, "tests", "fixtures", fixture);
  fs.cpSync(source, dir, { recursive: true, filter: (source) => !BUILT.has(source) });

  const code = await buildJson(dir);
  if (code !== 0) return code;

  fs.rmSync(READER_STATIC, { recursive: true, force: true });
  fs.mkdirSync(READER_STATIC, { recursive: true });
  fs.cpSync(path.join(dir, "json"), READER_STATIC, { recursive: true });
  return 0;
}

if (process.argv[1]?.endsWith("build-reader-course.ts")) {
  const fixture = process.argv[2] ?? "minimal-course";
  const code = await buildReaderCourse(fixture);
  process.stdout.write(code === 0 ? `wrote ${fixture} into ${READER_STATIC}\n` : `${fixture} did not build\n`);
  process.exitCode = code;
}
