/**
 * Builds the fixture courses into the reader's static/ folder.
 *
 *     pnpm generate:reader-course [minimal-course|demo-course|learn]
 *
 * The reader needs a course to read, and on this rung there is no server to fetch one from.
 * So `tutors build` writes tutors.json and its assets into `src/apps/reader/static/`, and
 * Vite serves them as if they were published.
 *
 * The course named on the command line (minimal-course by default) goes at the root, where `/`
 * finds it. Every fixture also goes below a folder of its own name, so `/?course=/demo-course/tutors.json`
 * opens a second course on the same origin. That is what lets the browser tests prove that a
 * course chosen with `?course=` survives following its cards: the second course lives under a
 * path, so its id carries an encoded slash through every URL.
 *
 * `learn` is the rung's own small course, from learn/ rather than tests/fixtures/. `pnpm learn` asks
 * for it, so the course about this rung opens in this rung's reader.
 *
 * This file is the seam between the two halves at their most literal: the authoring side
 * writes a file, the reading side reads it, and nothing else passes between them. A real
 * deployment replaces this script with a URL and changes nothing else.
 *
 * Two files that are not course content join it. `icons/` is the reader's own and committed,
 * so it is left in place, as are the two Excalidraw pages a whiteboard draws in (rung 8). pdf.js renders talks in a worker it loads from `/pdf.worker.min.mjs`
 * (the mono-repo commits that file into its static folder); here it is copied from the
 * installed pdfjs-dist, so it cannot drift from the library that asks for it.
 */
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson } from "@tutors/cli";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

export const READER_STATIC = path.join(root, "src", "apps", "reader", "static");
const FIXTURES = path.join(root, "tests", "fixtures");
const LEARN = path.join(root, "learn");
/** What `pnpm learn:build` writes into learn/. Output, not course. */
const BUILT = new Set([path.join(LEARN, "json"), path.join(LEARN, "html")]);
const KEEP = new Set(["icons", "excalidraw-editor.html", "excalidraw-viewer.html"]);

async function built(fixture: string): Promise<string | undefined> {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "reader-course-"));
  const dir = path.join(parent, fixture);
  fs.cpSync(fixture === "learn" ? LEARN : path.join(FIXTURES, fixture), dir, { recursive: true, filter: (source) => !BUILT.has(source) });
  return (await buildJson(dir)) === 0 ? path.join(dir, "json") : undefined;
}

export async function buildReaderCourse(fixture: string): Promise<number> {
  const fixtures = fs.readdirSync(FIXTURES, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const outputs = new Map<string, string>();
  for (const name of fixture === "learn" ? [...fixtures, "learn"] : fixtures) {
    const json = await built(name);
    if (!json) return 1;
    outputs.set(name, json);
  }
  if (!outputs.has(fixture)) return 1;

  fs.mkdirSync(READER_STATIC, { recursive: true });
  for (const entry of fs.readdirSync(READER_STATIC)) {
    if (!KEEP.has(entry)) fs.rmSync(path.join(READER_STATIC, entry), { recursive: true, force: true });
  }
  fs.cpSync(outputs.get(fixture)!, READER_STATIC, { recursive: true });
  for (const [name, json] of outputs) fs.cpSync(json, path.join(READER_STATIC, name), { recursive: true });

  const components = createRequire(path.join(root, "src", "ui", "components", "package.json"));
  fs.copyFileSync(components.resolve("pdfjs-dist/build/pdf.worker.min.mjs"), path.join(READER_STATIC, "pdf.worker.min.mjs"));
  return 0;
}

if (process.argv[1]?.endsWith("build-reader-course.ts")) {
  const fixture = process.argv[2] ?? "minimal-course";
  const code = await buildReaderCourse(fixture);
  process.stdout.write(code === 0 ? `wrote ${fixture} (and every fixture below its own name) into ${READER_STATIC}\n` : `${fixture} did not build\n`);
  process.exitCode = code;
}
