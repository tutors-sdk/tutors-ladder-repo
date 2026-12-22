/**
 * The small course in `learn/` is built by this rung's own program, so it must keep building as
 * the program changes. It is content, not a requirement on `tutors`: requirement 0003 already
 * says a valid course builds. This test holds that this particular course is one, and that it
 * keeps its fixed shape of two topics.
 *
 * It builds a copy in a temporary folder, as the requirement tests do, so running the tests
 * never writes into `learn/html/`.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildWebsite } from "../../src/apps/cli/tutors.ts";
import { parseCourse } from "../../src/course/generator/authoring.ts";
import type { Composite } from "../../src/course/model/index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const learn = path.join(here, "..", "..", "learn");

describe("the course in learn/", () => {
  it("has exactly two topics: this rung, and the companion", () => {
    const [course] = parseCourse(learn, true);
    const topics = (course as Composite).los;
    expect(topics.map((t) => t.type)).toEqual(["topic", "topic"]);
    expect(topics.map((t) => t.id)).toEqual(["topic-01-this-rung", "topic-02-companion"]);
  });

  it("builds with tutors website and exits zero", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rung-1-learn-"));
    fs.cpSync(learn, dir, { recursive: true, filter: (src) => path.basename(src) !== "html" });

    const code = await buildWebsite(dir);

    expect(code).toBe(0);
    expect(fs.existsSync(path.join(dir, "html", "index.html"))).toBe(true);
  }, 60_000);
});
